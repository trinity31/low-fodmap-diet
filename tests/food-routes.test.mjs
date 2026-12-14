import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,access} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {env,post,envelope} from './helpers/food-fixtures.mjs';
test('actual Next route exports initialize lazily and reject public paid research',async()=>{
 const root=await mkdtemp(join(tmpdir(),'food-route-'));const dir=join(root,'persistent-db');
 const names=['DATABASE_URL','VERCEL',...Object.keys(env)];const previous=Object.fromEntries(names.map(n=>[n,process.env[n]]));
 const originalFetch=globalThis.fetch;let calls=0;
 try {
  for(const n of names)delete process.env[n];Object.assign(process.env,env,{FOOD_LOCAL_DB_PATH:dir});
  globalThis.fetch=async(endpoint)=>{assert.equal(endpoint,'https://api.openai.com/v1/responses');calls++;return Response.json(envelope());};
  const {GET}=await import('../app/api/foods/route.ts');const {POST}=await import('../app/api/foods/research/route.ts');
  const {closeFoodRuntime}=await import('../lib/server/food-runtime.ts');
  await assert.rejects(()=>access(dir));
  const initial=await GET(new Request('http://localhost:3000/api/foods?limit=1000'));const list=await initial.json();
  assert.equal(initial.status,200);assert.equal(list.total,201);assert.equal(list.items.length,201);
  assert.equal((await POST(post('새 음식 합성'))).status,403);assert.equal(calls,0);
  await closeFoodRuntime();
  const cached=await POST(post('새 음식 합성'));const body=await cached.json();assert.equal(cached.status,403);assert.equal(body.error,'forbidden');assert.equal(calls,0);
  await closeFoodRuntime();
 }finally {globalThis.fetch=originalFetch;for(const n of names){if(previous[n]===undefined)delete process.env[n];else process.env[n]=previous[n];}await rm(root,{recursive:true,force:true});}
});
