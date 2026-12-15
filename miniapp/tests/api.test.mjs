import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicTransport,imageUrl,loadMenus,API_ORIGIN} from '../src/api.ts';
import {menus} from '../../lib/catalog.ts';
import {FoodCatalogClient} from '../../lib/food-client.ts';

test('public transport uses the deployed server without credentials or private headers',async()=>{
 const calls=[];const transport=createPublicTransport(async(url,options)=>{calls.push({url,options});return Response.json({accepted:true,id:'request'});});
 await transport('/api/foods?q=%EC%8C%80%EB%B0%A5');await transport('/api/food-requests',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{"query":"새 재료"}'});
 assert.equal(calls[0].url,API_ORIGIN+'/api/foods?q=%EC%8C%80%EB%B0%A5');assert.equal(calls[1].options.credentials,'omit');assert.equal(calls[1].options.headers.get('content-type'),'application/json');
 for(const path of ['/api/admin/requests','/api/ai-menu','/api/foods/research','https://evil.example/api/foods','//evil.example/api/foods','/api/foods/../admin/requests'])await assert.rejects(()=>transport(path));
 await assert.rejects(()=>transport('/api/foods',{headers:{Authorization:'synthetic'}}));assert.equal(calls.length,2);
});
test('food search and an explicit addition preserve the existing request contract',async()=>{
 const urls=[];const client=new FoodCatalogClient(createPublicTransport(async(url,options)=>{urls.push(url);return options.method==='POST'?Response.json({accepted:true,id:'request'}):Response.json({items:[],total:0,limit:1000,offset:0,researchAvailable:false});}));
 client.setQuery('새 식재료');await client.search();assert.equal(urls.length,1);await client.requestAddition();assert.equal(urls[1],API_ORIGIN+'/api/food-requests');assert.equal(client.snapshot.notice,'요청이 접수되었습니다');client.dispose();
});
test('images use known menu paths and public image UUIDs only',()=>{
 assert.equal(imageUrl(menus[0].imageSrc),API_ORIGIN+menus[0].imageSrc);
 assert.equal(imageUrl('/api/menu-images/11111111-2222-4333-8444-555555555555'),API_ORIGIN+'/api/menu-images/11111111-2222-4333-8444-555555555555');
 for(const path of ['https://evil.example/photo.webp','/api/admin/menu-images/11111111-2222-4333-8444-555555555555','/menus/unknown.webp','//evil.example/a.webp'])assert.throws(()=>imageUrl(path));
});
test('menu reads preserve the complete static catalog when the DB has no added menus',async()=>{
 const result=await loadMenus(createPublicTransport(async()=>Response.json({items:[],foods:[]})));
 assert.equal(result.menus.length,menus.length);assert.deepEqual(result.menus.map(item=>item.id),menus.map(item=>item.id));
});
test('network and non-JSON failures expose a Korean retry message without internal details',async()=>{
 for(const provider of [async()=>{throw new TypeError('synthetic-private-network-detail');},async()=>new Response('synthetic-private-proxy-detail',{status:502})]){
  const transport=createPublicTransport(provider);
  await assert.rejects(()=>transport('/api/foods'),error=>/[가-힣]/u.test(error.message)&&!error.message.includes('synthetic-private'));
 }
});
