import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {setup,request} from './helpers/admin-context.mjs';
import {answer,envelope} from './helpers/food-fixtures.mjs';
import {AdminRequestFeedback} from '../components/admin-feedback.tsx';
import {paidWindows} from '../lib/server/admin-quota.ts';

test('hourly and daily retry windows roll over at UTC year boundaries',()=>{
 const windows=paidWindows(new Date('2026-12-31T23:59:59.000Z'));
 assert.equal(windows.hour.resetsAt,'2027-01-01T00:00:00.000Z');assert.equal(windows.day.resetsAt,windows.hour.resetsAt);
});

test('three unapproved investigations fill the hourly quota and a fourth reports the next allowed time',async()=>{
 let calls=0;const c=await setup(async(_url,init)=>{calls++;const query=JSON.parse(JSON.parse(init.body).input[0].content).foodQuery;return Response.json(envelope(answer({name:query,evidence:'limited',portionVerified:false})));});
 try{
  const cookie=await c.login();let last;
  for(const query of ['생크림 검증','미나리 검증','아욱 검증','냉이 검증']){
   const {id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query}))).json();
   last=await c.handlers.actionPOST(request('/api/admin/requests',{id,version:1,action:'research'},cookie));
   assert.equal(last.status,query==='냉이 검증'?429:200);
  }
  const data=await last.json();assert.equal(data.scope,'hour');assert.equal(data.limit,3);assert.match(data.message,/시간당 3회/);assert.ok(Number(last.headers.get('retry-after'))>0);
  const reset=new Date();reset.setUTCMinutes(0,0,0);reset.setUTCHours(reset.getUTCHours()+1);assert.equal(data.retryAt,reset.toISOString());assert.equal(calls,3);
  const list=await (await c.handlers.requestsGET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}))).json();
  assert.equal(list.paidUsage.hour.used,3);assert.equal(list.paidUsage.hour.limit,3);assert.equal(list.paidUsage.day.used,3);assert.equal(list.items.find(item=>item.query==='냉이 검증').version,1);
 }finally{await c.close();}
});
test('request feedback includes an accessible inline error and explicit retry time',()=>{
 const html=renderToStaticMarkup(React.createElement(AdminRequestFeedback,{message:'시간당 3회 한도에 도달했습니다.',error:true,retryAt:'2026-12-14T14:00:00.000Z'}));
 assert.match(html,/role="alert"/);assert.match(html,/시간당 3회/);assert.match(html,/다시 가능한 시간/);assert.match(html,/date[Tt]ime="2026-12-14T14:00:00.000Z"/);assert.match(html,/23:00/);
});
