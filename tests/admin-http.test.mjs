import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,request,password} from './helpers/admin-context.mjs';

test('Toss can submit public food requests without gaining administrator write access',async()=>{
 let calls=0;const c=await setup(async()=>{calls++;throw new Error('unexpected provider call');});
 try{
  const cookie=await c.login();
  for(const origin of ['https://low-fodmap-diet.apps.tossmini.com','https://low-fodmap-diet.private-apps.tossmini.com']){
   const response=await c.handlers.requestsPOST(request('/api/food-requests',{query:'토스 검증 재료'},'',origin));
   assert.equal(response.status,202);
   assert.equal((await response.json()).accepted,true);
   assert.equal((await c.handlers.sessionPOST(request('/api/admin/session',{password},'',origin))).status,403);
   assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{action:'research',id:'any',version:1},cookie,origin))).status,403);
  }
  assert.equal((await c.repository.list(0)).total,1);assert.equal(calls,0);
 }finally{await c.close();}
});

test('public requests never dispatch AI; unauthorized and cross-origin admin operations fail closed',async()=>{
 let calls=0;const c=await setup(async()=>{calls++;throw new Error('should not call provider');});
 try {
  assert.equal((await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 식재료'}))).status,202);
  assert.equal((await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 식재료'},'','https://evil.com'))).status,403);
  assert.equal((await c.handlers.requestsGET(new Request('http://localhost:3000/api/admin/requests'))).status,401);
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{action:'research',id:'any',version:1}))).status,401);
  assert.equal((await c.handlers.sessionPOST(request('/api/admin/session',{password:'wrong'}))).status,401);
  const cookie=await c.login();
  const r=await c.handlers.requestsGET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}));
  const list=await r.json();assert.equal(list.items[0].query,'새 식재료');assert.equal(list.items[0].food,null);
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{action:'research',id:list.items[0].id,version:1},cookie,'https://evil.com'))).status,403);
  assert.equal(calls,0);
  await c.handlers.sessionDELETE(new Request('http://localhost:3000/api/admin/session',{method:'DELETE',headers:{cookie,origin:'http://localhost:3000'}}));
  assert.equal((await c.handlers.requestsGET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}))).status,401);
 }finally{await c.close();}
});
test('login throttles persist in the DB and missing configuration never opens admin access',async()=>{
 const c=await setup();try {
  for(let i=0;i<10;i++)assert.equal((await c.handlers.sessionPOST(request('/api/admin/session',{password:'wrong'}))).status,401);
  assert.equal((await c.handlers.sessionPOST(request('/api/admin/session',{password}))).status,429);
 }finally{await c.close();}
 const missing=await setup(undefined,{ADMIN_PASSWORD_HASH:undefined});try {
  assert.equal((await missing.handlers.sessionPOST(request('/api/admin/session',{password}))).status,503);
 }finally{await missing.close();}
});
