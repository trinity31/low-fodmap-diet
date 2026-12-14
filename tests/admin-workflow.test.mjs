import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,request} from './helpers/admin-context.mjs';
import {answer,envelope} from './helpers/food-fixtures.mjs';

test('research stays private until reviewed approval; edits persist and stale approval cannot overwrite',async()=>{
 let calls=0;const c=await setup(async()=>{calls++;return Response.json(envelope(answer({name:'새 재료'})));});
 try {
  const cookie=await c.login();const r=await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 재료'}));const {id}=await r.json();
  let item=await c.repository.get(id);
  const action=async(action,extra={},version=item.version)=>c.handlers.actionPOST(request('/api/admin/requests',{id,action,version,...extra},cookie));
  let response=await action('research');assert.equal(response.status,200);item=(await response.json()).item;
  assert.equal(item.status,'review');assert.equal(calls,1);assert.equal(await c.foods.find('새 재료'),null);
  assert.deepEqual(item.food.aliases,[]);
  const food={...item.food,category:'채소',note:'관리자가 수정한 주의사항'};
  response=await action('saveFood',{food});assert.equal(response.status,200);item=(await response.json()).item;
  assert.equal((await action('approve',{},1)).status,409);
  response=await action('approve');assert.equal(response.status,200);item=(await response.json()).item;
  assert.equal(item.status,'approved');assert.equal((await c.foods.find('새 재료')).note,food.note);
  assert.equal((await action('approve')).status,409);assert.equal(calls,1);
 }finally{await c.close();}
});
test('admin paid limits are shared and failures do not publish food or leak provider errors',async()=>{
 let calls=0;const c=await setup(async()=>{calls++;throw new Error('provider-private-detail');},{FOOD_RESEARCH_DAILY_LIMIT:'1'});
 try {
  const cookie=await c.login();
  for(const [query,expected] of [['실패 재료',502],['초과 재료',429]]){
   const {id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query}))).json();
   const r=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'research',version:1},cookie));
   if(expected===429){const error=await r.clone().json();assert.equal(error.scope,'day');assert.equal(error.limit,1);assert.ok(Number.isFinite(Date.parse(error.retryAt)));}
   assert.equal(r.status,expected);assert.ok(!(await r.text()).includes('provider-private-detail'));assert.equal(await c.foods.find(query),null);
  }
  assert.equal(calls,1);
 }finally{await c.close();}
});
test('request validation, source editing and rejected requests cannot bypass review',async()=>{
 const c=await setup(async()=>Response.json(envelope(answer({name:'새 재료'}))));try{
  for(const query of ['', 'English only','새\u0000재료','새'.repeat(81)])assert.equal((await c.handlers.requestsPOST(request('/api/food-requests',{query}))).status,400);
  const cookie=await c.login();const {id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 재료'}))).json();
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'approve',version:1},cookie))).status,409);
  const r=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'research',version:1},cookie));const {item}=await r.json();
  const unsafe={...item.food,sourceUrls:['javascript:alert(1)']};
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'approve',version:item.version,food:unsafe},cookie))).status,400);
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'reject',version:item.version},cookie))).status,200);
  const rejected=await c.repository.get(id);assert.equal(rejected.status,'rejected');assert.equal(await c.foods.find('새 재료'),null);
 }finally{await c.close();}
});
test('concurrent research dispatches once and rejects substituted foods without catalog writes',async()=>{
 let release,entered;const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);let calls=0;
 const c=await setup(async()=>{calls++;entered();await gate;return Response.json(envelope(answer({name:'다른 재료'})));});
 try {
  const cookie=await c.login();const {id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 재료'}))).json();
  const data={id,action:'research',version:1};const first=c.handlers.actionPOST(request('/api/admin/requests',data,cookie));await started;
  const second=await c.handlers.actionPOST(request('/api/admin/requests',data,cookie));assert.equal(second.status,409);release();
  assert.equal((await first).status,502);assert.equal(calls,1);assert.equal(await c.foods.find('새 재료'),null);
  assert.equal((await c.repository.get(id)).status,'pending');
 }finally{release();await c.close();}
});
