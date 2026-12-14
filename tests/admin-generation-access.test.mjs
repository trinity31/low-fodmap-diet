import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {setup,request} from './helpers/admin-context.mjs';
import {answer,envelope} from './helpers/food-fixtures.mjs';
import {AdminRequestFeedback} from '../components/admin-feedback.tsx';

test('authenticated admins can research more than ten ingredients despite old quota settings and stored counters',async()=>{
 let calls=0;const c=await setup(async(_url,init)=>{calls++;const query=JSON.parse(JSON.parse(init.body).input[0].content).foodQuery;return Response.json(envelope(answer({name:query,evidence:'limited',portionVerified:false})));},{FOOD_RESEARCH_DAILY_LIMIT:'1',FOOD_RESEARCH_IP_HOURLY_LIMIT:'1'});
 try{
  const cookie=await c.login(),now=new Date().toISOString();
  for(const key of [`paid:hour:${now.slice(0,13)}`,`paid:day:${now.slice(0,10)}`])await c.db.query("INSERT INTO fodmap_admin_limits(key,count,expires_at) VALUES($1,1000,CURRENT_TIMESTAMP+INTERVAL '1 day')",[key]);
  for(let i=0;i<11;i++){
   const id=await c.repository.request(`조사 검증 재료 ${i}`,`visitor-${i}`);
   const response=await c.handlers.actionPOST(request('/api/admin/requests',{id,version:1,action:'research'},cookie));
   assert.equal(response.status,200,await response.clone().text());
  }
  assert.equal(calls,11);
  const list=await (await c.handlers.requestsGET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}))).json();assert.equal(list.paidUsage,undefined);
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{id:list.items[0].id,version:list.items[0].version,action:'research'}))).status,401);assert.equal(calls,11);
 }finally{await c.close();}
});
test('request feedback retains an accessible inline error without quota reset text',()=>{
 const html=renderToStaticMarkup(React.createElement(AdminRequestFeedback,{message:'웹 조사 결과를 검증하지 못했습니다.',error:true}));
 assert.match(html,/role="alert"/);assert.match(html,/웹 조사 결과/);assert.doesNotMatch(html,/다시 가능한 시간/);
});
