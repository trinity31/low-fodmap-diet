import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,request} from './helpers/admin-context.mjs';
import {answer,envelope,env} from './helpers/food-fixtures.mjs';
import {generateRecipe} from '../lib/server/recipe-provider.ts';
import {filterMenusByIngredients} from '../lib/recommendation.ts';

const low={id:'rice',name:'쌀',category:'곡류',fodmap:'저포드맵',serving:'',note:'조리 예시',aliases:[],sourceUrls:[],checkedAt:'2026-12-14',evidence:'secondary',origin:'seed'};
const draft=target=>({name:'새 재료 밥',summary:'새 재료를 넣은 1인분 조리 예시',ingredients:[{id:target,amount:'20g'},{id:'rice',amount:'50g'}],steps:['재료를 씻습니다.','재료를 충분히 익힙니다.','그릇에 담습니다.'],note:'검토가 필요한 AI 조리 초안입니다.'});
const recipeEnvelope=data=>({status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(data)}]}]});

test('generated recipes must contain the target, use existing low foods and never accept remote image paths',async()=>{
 const foods=[low,{...low,id:'target',name:'새 재료'}],target=foods[1];let sent;
 const valid=await generateRecipe(target,foods,env,async(_url,init)=>{sent=JSON.parse(init.body);return Response.json(recipeEnvelope({...draft(target.id),imageSrc:'https://evil.test/x'}));});
 assert.equal(valid.imageSrc,'/menus/recipe-placeholder.svg');assert.ok(valid.mainIngredientIds.includes(target.id));assert.equal(sent.store,false);assert.equal(sent.tools,undefined);
 for(const data of [{...draft('missing')}, {...draft(target.id),ingredients:[{id:'rice',amount:'50g'}]}, {...draft(target.id),steps:[]}, {...draft(target.id),ingredients:[{id:target.id,amount:''}]}]){
  await assert.rejects(()=>generateRecipe(target,foods,env,async()=>Response.json(recipeEnvelope(data))));
 }
 await assert.rejects(()=>generateRecipe({...target,fodmap:'고포드맵'},foods,env,async()=>{throw new Error('must not dispatch');}));
});
test('recipe generation remains private until edited approval and published menus match the requested ingredient',async()=>{
 let foodId,calls=0;
 const c=await setup(async(_url,init)=>{calls++;const body=JSON.parse(init.body);return Response.json(body.tools?envelope(answer({name:'새 재료'})):recipeEnvelope(draft(foodId)));},{FOOD_RESEARCH_DAILY_LIMIT:'1',FOOD_RESEARCH_IP_HOURLY_LIMIT:'1'});
 try {
  await c.foods.complete(low.name,low);
  const cookie=await c.login(),{id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query:'새 재료'}))).json();
  let item=await c.repository.get(id);
  const action=async(action,extra={})=>{const r=await c.handlers.actionPOST(request('/api/admin/requests',{id,action,version:item.version,...extra},cookie));const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));item=data.item;};
  await action('research');await action('approve');foodId=item.food.id;
  await action('generateRecipe');assert.equal(item.recipePublished,false);assert.equal((await c.handlers.menusGET()).status,200);
  assert.deepEqual((await (await c.handlers.menusGET()).json()).items,[]);
  const invalid=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'publishRecipe',version:item.version,recipe:{...item.recipe,ingredients:[{id:'rice',amount:'50g'}]}},cookie));
  assert.equal(invalid.status,400);assert.equal((await c.repository.get(id)).recipePublished,false);
  const changed={...item.recipe,name:'관리자가 수정한 새 재료 밥'};
  await action('saveRecipe',{recipe:changed});await action('publishRecipe',{recipe:{...item.recipe,summary:'검토 후 공개한 조리 예시'}});
  const publicData=await (await c.handlers.menusGET()).json();assert.equal(publicData.items.length,1);assert.equal(publicData.items[0].name,changed.name);
  assert.equal(filterMenusByIngredients(publicData.items,[foodId]).length,1);assert.ok(publicData.foods.some(food=>food.id===foodId&&food.name==='새 재료'));
  const response=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'generateRecipe',version:item.version},cookie));assert.equal(response.status,409);assert.equal(calls,2);
 }finally{await c.close();}
});
test('caution foods never dispatch low-FODMAP recipe generation',async()=>{
 let calls=0;const c=await setup(async()=>{calls++;return Response.json(envelope(answer({name:'주의 재료',evidence:'limited',portionVerified:false})));});
 try{
  const cookie=await c.login();const {id}=await (await c.handlers.requestsPOST(request('/api/food-requests',{query:'주의 재료'}))).json();
  let r=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'research',version:1},cookie));let item=(await r.json()).item;
  r=await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'approve',version:item.version},cookie));item=(await r.json()).item;
  assert.equal(item.food.fodmap,'주의');assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',{id,action:'generateRecipe',version:item.version},cookie))).status,409);assert.equal(calls,1);
 }finally{await c.close();}
});
