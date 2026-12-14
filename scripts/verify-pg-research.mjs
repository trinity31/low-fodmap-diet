// Independent external PostgreSQL wire-protocol + real handler acceptance.
// Provider I/O is explicitly SYNTHETIC; no real API key or model is used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { openDatabase, FoodRepository } from '../lib/server/food-repository.ts';
import { createFoodHandlers } from '../lib/server/food-http.ts';
import { answer, envelope } from '../tests/helpers/food-fixtures.mjs';

const pgBin = process.env.FOOD_TEST_PG_BIN;
if (!pgBin) throw new Error('Set FOOD_TEST_PG_BIN to installed test PostgreSQL binaries');
const root = process.cwd();
const evidence = path.join(root, 'evidence/food-search');
fs.mkdirSync(evidence, { recursive: true });
const scratch = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'food-wire-'));
fs.chmodSync(scratch, 0o700);
const sockets = path.join(scratch, 's'); fs.mkdirSync(sockets, { mode: 0o700 });
const data = path.join(scratch, 'd');
const baseEnv = Object.fromEntries(['PATH','HOME','LANG','TMPDIR'].filter(k=>process.env[k]).map(k=>[k,process.env[k]]));
function pg(args) {
  const r=spawnSync(path.join(pgBin,args[0]),args.slice(1),{env:baseEnv,encoding:'utf8',timeout:30000});
  if(r.status!==0) throw new Error('Private PostgreSQL command failed: '+args[0]+' '+r.stderr);
}
const tests=[];let started=false;let db,db2;
async function check(name,fn){await fn();tests.push({name,passed:true});console.log('PASS',name);}
const post = query=>new Request('http://localhost:3107/api/foods/research',{method:'POST',headers:{origin:'http://localhost:3107','content-type':'application/json'},body:JSON.stringify({query})});
try {
  pg(['initdb','-D',data,'-A','trust','--encoding=UTF8','--locale=C']);
  pg(['pg_ctl','-D',data,'-l',path.join(scratch,'postgres.log'),'-o',`-k ${sockets} -c listen_addresses=''`,'-w','start']);started=true;
  const env={DATABASE_URL:`postgresql://${os.userInfo().username}@localhost/postgres?host=${encodeURIComponent(sockets)}`,
    OPENAI_API_KEY:'synthetic-integration-not-a-real-key',OPENAI_MODEL:'synthetic-test-model',
    FOOD_RESEARCH_RATE_SECRET:'synthetic-integration-secret-0123456789',APP_ORIGIN:'http://localhost:3107'};
  const seeds=JSON.parse(fs.readFileSync('data/foods-seed.json','utf8'));
  db=await openDatabase(env);const repository=new FoodRepository(db);await repository.initialize(seeds);
  let calls=0;
  const transport=async(url,init)=>{
    calls++;assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(init.headers.Authorization,'Bearer synthetic-integration-not-a-real-key');
    const body=JSON.parse(init.body);assert.equal(body.model,'synthetic-test-model');assert.equal(body.tools[0].type,'web_search');assert.equal(body.store,false);
    return Response.json(envelope(answer({name:'합성 검증 식품',aliases:['합성식품별칭']})));
  };
  const handlers=createFoodHandlers({repository,env,transport});
  await check('actual pg adapter research inserts record and subsequent exact lookup makes no second provider call',async()=>{
    const first=await handlers.POST(post('합성 검증 식품'));assert.equal(first.status,200);assert.equal((await first.json()).source,'web');
    const cached=await handlers.POST(post('  합성   검증 식품 '));assert.equal(cached.status,200);assert.equal((await cached.json()).source,'database');assert.equal(calls,1);
    assert.equal(await repository.find('합성식품별칭'),null);
    assert.equal((await repository.list('',1000,0)).total,242);
  });
  await check('external pg pool close/reopen preserves newly researched record and all legacy IDs',async()=>{
    await db.close();db=null;db2=await openDatabase(env);const reopened=new FoodRepository(db2);await reopened.initialize(seeds);
    assert.equal((await reopened.list('',1000,0)).total,242);
    const h=createFoodHandlers({repository:reopened,env,transport:async()=>{throw new Error('must not dispatch');}});
    const r=await h.POST(post('합성 검증 식품'));assert.equal(r.status,200);assert.equal((await r.json()).source,'database');
    for(const id of ['rice','buckwheat','potato','zucchini','carrot','spinach','cucumber','tomato','egg','tofu','chicken','beef','salmon','seaweed','sesame','green-onion-top','onion','garlic'])
      assert.ok((await reopened.list('',1000,0)).items.some(f=>f.id===id));
  });
  await check('real pg transaction refuses unrelated provider record without poisoning requested query',async()=>{
    const repo=new FoodRepository(db2);const h=createFoodHandlers({repository:repo,env,transport:async()=>Response.json(envelope(answer({name:'엉뚱한 식품',aliases:[]})))});
    const r=await h.POST(post('관련없는검증검색'));assert.equal(r.status,502);assert.equal(await repo.find('관련없는검증검색'),null);assert.equal(await repo.find('엉뚱한 식품'),null);
    assert.equal((await repo.list('',1000,0)).total,242);
  });
  fs.writeFileSync(path.join(evidence,'pg-wire-acceptance.json'),JSON.stringify({passed:true,tests,externalPostgreSQL:true,realProviderCalls:0,syntheticProviderCalls:calls,foodsAfterSyntheticInsert:242},null,2));
  console.log('PG_WIRE_ACCEPTANCE_PASSED',tests.length);
} catch(error){fs.writeFileSync(path.join(evidence,'pg-wire-failure.json'),JSON.stringify({passed:false,completedTests:tests,error:String(error)},null,2));throw error;}
finally {
  if(db)await db.close();if(db2)await db2.close();
  if(started)pg(['pg_ctl','-D',data,'-m','fast','-w','stop']);
  fs.rmSync(scratch,{recursive:true,force:true});
}
