import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {env,answer,envelope} from './helpers/food-fixtures.mjs';
import {request,password} from './helpers/admin-context.mjs';
import {hashPassword} from '../lib/server/admin-auth.ts';
import {readFileSync} from 'node:fs';

test('actual admin routes persist reviewed food and published recipes across a runtime restart',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'admin-routes-')),names=['DATABASE_URL','VERCEL','ADMIN_PASSWORD_HASH',...Object.keys(env)],previous=Object.fromEntries(names.map(name=>[name,process.env[name]]));
 const originalFetch=globalThis.fetch;let foodId,calls=0;
 const {closeFoodRuntime}=await import('../lib/server/food-runtime.ts');
 try{
  for(const name of names)delete process.env[name];Object.assign(process.env,env,{FOOD_LOCAL_DB_PATH:dir,ADMIN_PASSWORD_HASH:await hashPassword(password)});
  globalThis.fetch=async(url,init)=>{calls++;if(url==='https://api.openai.com/v1/images/generations')return Response.json({data:[{b64_json:readFileSync('public/menus/rice-egg-spinach-bowl.webp').toString('base64')}]});assert.equal(url,'https://api.openai.com/v1/responses');const body=JSON.parse(init.body);return Response.json(body.tools?envelope(answer({name:'검증용새재료'})):{status:'completed',output:[{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify({name:'검증용새재료 밥',summary:'합성 검증용 조리 예시',ingredients:[{id:foodId,amount:'10g'},{id:'rice',amount:'50g'}],steps:['씻기','조리하기','담기'],note:'합성 테스트'})}]}]});};
  const session=await import('../app/api/admin/session/route.ts'),requests=await import('../app/api/admin/requests/route.ts'),publicRequests=await import('../app/api/food-requests/route.ts'),menus=await import('../app/api/menus/route.ts');
  assert.equal((await requests.GET(new Request('http://localhost:3000/api/admin/requests'))).status,401);
  const login=await session.POST(request('/api/admin/session',{password}));assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
  const {id}=await (await publicRequests.POST(request('/api/food-requests',{query:'검증용새재료'}))).json();let version=1;
  for(const action of ['research','approve','generateRecipe','publishRecipe','generateImage','approveImage']){
   const list=await (await requests.GET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}))).json();const item=list.items.find(item=>item.id===id);foodId=item.food?.id;version=item.version;
   const r=await requests.POST(request('/api/admin/requests',{id,version,action,...(action==='publishRecipe'?{recipe:item.recipe}:{})},cookie));assert.equal(r.status,200,await r.clone().text());
  }
  await closeFoodRuntime();
  const published=await (await menus.GET(new Request('http://localhost:3000/api/menus'))).json();assert.equal(published.items.length,1);assert.equal(published.items[0].ingredients[0].id,foodId);assert.equal(calls,3);
  const images=await import('../app/api/menu-images/[id]/route.ts');const photo=await images.GET(new Request('http://localhost:3000'+published.items[0].imageSrc));assert.equal(photo.status,200);assert.equal(photo.headers.get('content-type'),'image/webp');assert.ok(Buffer.from(await photo.arrayBuffer()).equals(readFileSync('public/menus/rice-egg-spinach-bowl.webp')));
  await session.DELETE(new Request('http://localhost:3000/api/admin/session',{method:'DELETE',headers:{cookie,origin:env.APP_ORIGIN}}));assert.equal((await requests.GET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}))).status,401);
 }finally{await closeFoodRuntime();globalThis.fetch=originalFetch;for(const name of names){if(previous[name]===undefined)delete process.env[name];else process.env[name]=previous[name];}await rm(dir,{recursive:true,force:true});}
});
