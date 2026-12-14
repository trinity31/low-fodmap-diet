import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {env,seed,post,answer,envelope} from './helpers/food-fixtures.mjs';
async function setup(transport,overrides={}) {
 const {openDatabase,FoodRepository}=await import('../lib/server/food-repository.ts');
 const {createFoodHandlers}=await import('../lib/server/food-http.ts');
 const dir=await mkdtemp(join(tmpdir(),'food-http-'));const db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
 const repository=new FoodRepository(db);await repository.initialize([seed]);
 return {repository,db,handlers:createFoodHandlers({repository,env:{...env,...overrides},transport}),async close(){await db.close();await rm(dir,{recursive:true,force:true});}};
}
test('invalid explicit origin or quota configuration cannot advertise paid research',async()=>{
 const {researchAvailable}=await import('../lib/server/food-http.ts');
 for(const overrides of [{APP_ORIGIN:'not-an-origin'},{FOOD_RESEARCH_DAILY_LIMIT:'0'},{FOOD_RESEARCH_IP_HOURLY_LIMIT:'NaN'},{FOOD_RESEARCH_RATE_SECRET:'short'}])assert.equal(researchAvailable({...env,...overrides}),false);
 assert.equal(researchAvailable({...env,VERCEL:'1',APP_ORIGIN:'http://localhost:3000'}),false);
});
test('HTTP unknown -> synthetic web -> durable save -> exact cached query with one billed dispatch',async()=>{
 let calls=0;const ctx=await setup(async()=>{calls++;return Response.json(envelope(answer({name:'테스트 식품',aliases:['다른 식품']})));});
 try {
  let response=await ctx.handlers.POST(post('테스트 식품'));assert.equal(response.status,200);const first=await response.json();
  assert.equal(first.source,'web');assert.equal(first.created,true);assert.equal(first.food.origin,'web');
  response=await ctx.handlers.POST(post('  테스트   식품 '));const second=await response.json();
  assert.equal(second.source,'database');assert.equal(second.food.id,first.food.id);assert.equal(calls,1);
  assert.deepEqual(first.food.aliases,[]);assert.equal(await ctx.repository.find('다른 식품'),null);
  const list=await ctx.handlers.GET(new Request('http://localhost:3000/api/foods?q=테스트&limit=1&offset=0'));
  const data=await list.json();assert.equal(data.total,1);assert.equal(data.items.length,1);assert.equal(data.researchAvailable,true);
 }finally{await ctx.close();}
});
test('unrelated provider food never inserts food or keys and repeat remains failed cooldown',async()=>{
 let calls=0;const ctx=await setup(async()=>{calls++;return Response.json(envelope(answer({name:'plain rice',aliases:['rice','onion juice']})));});
 try {
  const beforeFoods=await ctx.db.query('SELECT * FROM fodmap_foods ORDER BY id');
  const beforeKeys=await ctx.db.query('SELECT * FROM fodmap_keys ORDER BY key');
  const first=await ctx.handlers.POST(post('onion juice'));
  const firstBody=await first.json();
  const second=await ctx.handlers.POST(post(' ONION   JUICE '));
  const secondBody=await second.json();
  const afterFoods=await ctx.db.query('SELECT * FROM fodmap_foods ORDER BY id');
  const afterKeys=await ctx.db.query('SELECT * FROM fodmap_keys ORDER BY key');
  assert.deepEqual({first:first.status,second:second.status,calls,foodRows:afterFoods.rows,keyRows:afterKeys.rows},
   {first:502,second:409,calls:1,foodRows:beforeFoods.rows,keyRows:beforeKeys.rows});
  assert.equal(firstBody.food,undefined);assert.equal(secondBody.food,undefined);
  for(const key of ['onion juice','plain rice','rice'])assert.equal(await ctx.repository.find(key),null);
  assert.equal((await ctx.db.query('SELECT status FROM fodmap_jobs WHERE key=$1',['onion juice'])).rows[0].status,'failed');
 }finally{await ctx.close();}
});
test('normalized exact Korean names persist without promoting generated aliases or merging variants',async()=>{
 let calls=0;const ctx=await setup(async()=>{calls++;return Response.json(envelope(answer({name:'양파 주스',aliases:['onion juice']})));});
 try {
  const first=await ctx.handlers.POST(post('  양파   주스 '));assert.equal(first.status,200);
  const created=await first.json();assert.equal(created.source,'web');assert.equal(created.food.name,'양파 주스');
  for(const query of ['양파 주스','양파 주스']) {
   const response=await ctx.handlers.POST(post(query));assert.equal(response.status,200);
   const cached=await response.json();assert.equal(cached.source,'database');assert.equal(cached.food.id,created.food.id);
  }
  assert.equal(calls,1);assert.equal(await ctx.repository.find('onion juice'),null);
  assert.equal(await ctx.repository.find('양파 주스 분말'),null);
  assert.equal((await (await ctx.handlers.POST(post('apple'))).json()).source,'database');
  assert.equal(calls,1);
 }finally{await ctx.close();}
});
test('durable query claim prevents concurrent duplicate dispatch across handler instances',async()=>{
 let calls=0,release,started;const gate=new Promise(r=>release=r);const entered=new Promise(r=>started=r);
 const transport=async()=>{calls++;started();await gate;return Response.json(envelope(answer({name:'concurrent'})));};
 const ctx=await setup(transport);
 try {
  const {createFoodHandlers}=await import('../lib/server/food-http.ts');
  const other=createFoodHandlers({repository:ctx.repository,env,transport});
  const first=ctx.handlers.POST(post('concurrent'));await entered;
  const secondPromise=other.POST(post(' concurrent '));
  await new Promise(r=>setTimeout(r,100));release();const second=await secondPromise;
  assert.equal(second.status,409);assert.equal((await first).status,200);assert.equal(calls,1);
  const jobs=await ctx.db.query('SELECT status FROM fodmap_jobs');assert.equal(jobs.rows[0].status,'completed');
 }finally{release();await ctx.close();}
});
test('durable hashed hourly bucket caps default third dispatch and global budget caps all callers',async()=>{
 for(const overrides of [{},{FOOD_RESEARCH_DAILY_LIMIT:'2',FOOD_RESEARCH_IP_HOURLY_LIMIT:'100'}]) {
  let calls=0;const ctx=await setup(async(_endpoint,options)=>{calls++;const query=JSON.parse(JSON.parse(options.body).input[0].content).foodQuery;return Response.json(envelope(answer({name:query,aliases:[]})));},overrides);
  try {
   const cap=overrides.FOOD_RESEARCH_DAILY_LIMIT?2:3;
   for(let i=0;i<cap;i++)assert.equal((await ctx.handlers.POST(post(`quota-${i}`))).status,200);
   assert.equal((await ctx.handlers.POST(post('over-budget'))).status,429);assert.equal(calls,cap);
   const buckets=await ctx.db.query('SELECT key,count FROM fodmap_limits');assert.ok(buckets.rows.length>=2);
   assert.ok(buckets.rows.every(row=>!row.key.includes('127.0.0.1')&&!row.key.includes('unidentified')));
   assert.equal((await ctx.handlers.POST(post('apple'))).status,200);
  }finally{await ctx.close();}
 }
});
test('Origin, body, Unicode and pagination boundaries fail closed before provider dispatch',async()=>{
 let calls=0;const ctx=await setup(async()=>{calls++;throw new Error('must not dispatch');});
 try {
  for(const origin of ['https://evil.example','null',''])assert.equal((await ctx.handlers.POST(post('unknown',{origin}))).status,403);
  for(const query of ['', '😀'.repeat(81), '\ud800', 'bad\u0000input'])assert.equal((await ctx.handlers.POST(post(query))).status,400);
  assert.equal((await ctx.handlers.POST(new Request('http://localhost:3000/api/foods/research',{method:'POST',headers:{origin:env.APP_ORIGIN,'content-type':'application/json'},body:'x'.repeat(1025)}))).status,400);
  assert.equal((await ctx.handlers.POST(post('unknown',{'content-type':'text/plain'}))).status,400);
  for(const suffix of ['limit=0','limit=1001','limit=-1','offset=1.5','q='+encodeURIComponent('x'.repeat(81))])assert.equal((await ctx.handlers.GET(new Request('http://localhost:3000/api/foods?'+suffix))).status,400);
  const {createFoodHandlers}=await import('../lib/server/food-http.ts');
  const offline=createFoodHandlers({repository:ctx.repository,env:{FOOD_LOCAL_DB_PATH:'explicit-local'},transport:async()=>{throw new Error('not allowed');}});
  assert.equal((await offline.POST(post('apple'))).status,200);assert.equal((await offline.POST(post('unknown'))).status,503);
  assert.equal((await (await offline.GET(new Request('http://localhost:3000/api/foods'))).json()).researchAvailable,false);
  assert.equal(calls,0);
 }finally{await ctx.close();}
});
test('unverifiable or timeout provider failure never inserts and leaves durable cooldown; no transaction during I/O',async()=>{
 let calls=0,ctx;
 ctx=await setup(async()=>{calls++;assert.equal((await ctx.db.query('SELECT status FROM fodmap_jobs')).rows[0].status,'pending');return Response.json(envelope(answer({sourceUrls:[]})));});
 try {
  assert.equal((await ctx.handlers.POST(post('failed'))).status,502);
  assert.equal(await ctx.repository.find('failed'),null);assert.equal((await ctx.repository.list('',50,0)).total,1);
  assert.equal((await ctx.handlers.POST(post('failed'))).status,409);assert.equal(calls,1);
  assert.equal((await ctx.db.query('SELECT status FROM fodmap_jobs')).rows[0].status,'failed');
  const {createFoodHandlers}=await import('../lib/server/food-http.ts');
  const timeout=createFoodHandlers({repository:ctx.repository,env,transport:async()=>{calls++;throw new DOMException('synthetic timeout containing never-return-secret','TimeoutError');}});
  const response=await timeout.POST(post('timeout'));assert.equal(response.status,502);assert.ok(!(await response.text()).includes('secret'));
  assert.equal((await timeout.POST(post('timeout'))).status,409);assert.equal(calls,2);
  await ctx.db.query("INSERT INTO fodmap_jobs(key,status,updated_at) VALUES('unresolved','pending',CURRENT_TIMESTAMP-INTERVAL '1 day')");
  assert.equal((await timeout.POST(post('unresolved'))).status,409);assert.equal(calls,2);
 }finally{await ctx.close();}
});
test('a substituted canonical name cannot overwrite a seed or cache a misleading variant',async()=>{
 const ctx=await setup(async()=>Response.json(envelope(answer({name:'사과',fodmap:'저포드맵',aliases:['apple','apple juice']}))));
 try {
  assert.equal((await ctx.handlers.POST(post('apple juice'))).status,502);
  assert.equal(await ctx.repository.find('apple juice'),null);assert.equal((await ctx.repository.find('apple')).fodmap,'고포드맵');
  assert.equal((await ctx.repository.list('',50,0)).total,1);
 }finally{await ctx.close();}
});
