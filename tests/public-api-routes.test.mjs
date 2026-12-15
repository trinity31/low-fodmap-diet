import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {env} from './helpers/food-fixtures.mjs';
import {password,request} from './helpers/admin-context.mjs';
import {hashPassword} from '../lib/server/admin-auth.ts';
import {closeFoodRuntime} from '../lib/server/food-runtime.ts';
import * as foods from '../app/api/foods/route.ts';
import * as menus from '../app/api/menus/route.ts';
import * as additions from '../app/api/food-requests/route.ts';
import * as session from '../app/api/admin/session/route.ts';
import * as admin from '../app/api/admin/requests/route.ts';

const origins=['https://low-fodmap-diet.apps.tossmini.com','https://low-fodmap-diet.private-apps.tossmini.com'];
const routes=[{module:foods,path:'/api/foods',method:'GET'},{module:menus,path:'/api/menus',method:'GET'},{module:additions,path:'/api/food-requests',method:'POST'}];
const badOrigins=['https://evil.example','null','https://other.apps.tossmini.com','https://low-fodmap-diet.apps.tossmini.com.evil.example','https://sub.low-fodmap-diet.apps.tossmini.com','http://low-fodmap-diet.apps.tossmini.com','https://low-fodmap-diet.apps.tossmini.com:444','https://low-fodmap-diet.apps.tossmini.com/path','https://low-fodmap-diet.web.tossmini.com'];
function cors(response,origin){assert.equal(response.headers.get('access-control-allow-origin'),origin);assert.equal(response.headers.get('access-control-allow-credentials'),null);assert.match(response.headers.get('vary')??'',/(?:^|,\s*)Origin(?:,|$)/i);}
async function configured(run,enabled=true){
 const names=['DATABASE_URL','VERCEL','ADMIN_PASSWORD_HASH',...Object.keys(env)],previous=Object.fromEntries(names.map(name=>[name,process.env[name]]));
 const dir=enabled?await mkdtemp(join(tmpdir(),'toss-api-')):null,originalFetch=globalThis.fetch;let calls=0;
 await closeFoodRuntime();
 try{
  for(const name of names)delete process.env[name];
  if(enabled)Object.assign(process.env,env,{FOOD_LOCAL_DB_PATH:dir,ADMIN_PASSWORD_HASH:await hashPassword(password)});
  globalThis.fetch=async()=>{calls++;throw new Error('public API must not call a provider');};
  await run();assert.equal(calls,0);
 }finally{await closeFoodRuntime();globalThis.fetch=originalFetch;for(const name of names){if(previous[name]===undefined)delete process.env[name];else process.env[name]=previous[name];}if(dir)await rm(dir,{recursive:true,force:true});}
}
test('public preflight checks origin, endpoint method and headers without opening the DB',async()=>{
 await configured(async()=>{
  for(const route of routes)for(const origin of origins){
   const headers={origin,'access-control-request-method':route.method,'access-control-request-headers':'Content-Type'};
   const preflight=(patch={})=>new Request('http://localhost:3000'+route.path,{method:'OPTIONS',headers:{...headers,...patch}});
   const response=await route.module.OPTIONS(preflight());assert.equal(response.status,204);assert.equal(await response.text(),'');cors(response,origin);
   assert.equal((await route.module.OPTIONS(new Request('http://localhost:3000'+route.path,{method:'OPTIONS',headers:{origin,'access-control-request-method':route.method}}))).status,204);
   assert.equal(response.headers.get('access-control-max-age'),'600');assert.ok(response.headers.get('access-control-allow-methods').split(',').map(v=>v.trim()).includes(route.method));assert.equal(response.headers.get('access-control-allow-headers'),'Content-Type');
   for(const patch of [...badOrigins.map(origin=>({origin})),{'access-control-request-method':'DELETE'},{'access-control-request-method':route.method==='GET'?'POST':'GET'},{'access-control-request-method':''},{'access-control-request-headers':'Content-Type, Authorization'},{'access-control-request-headers':'X-Admin-Token'}]){
    const denied=await route.module.OPTIONS(preflight(patch));assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);
   }
   assert.equal((await route.module.OPTIONS(new Request('http://localhost:3000'+route.path,{method:'OPTIONS'}))).status,403);
  }
 },false);
});
test('public GET routes support Toss, preserve web reads and return readable validation failures',async()=>{
 await configured(async()=>{
  for(const route of routes.filter(r=>r.method==='GET')){
   for(const origin of [...origins,env.APP_ORIGIN]){
    const response=await route.module.GET(new Request('http://localhost:3000'+route.path,{headers:{origin}}));assert.equal(response.status,200);cors(response,origin);const body=await response.json();assert.ok(Array.isArray(body.items));assert.equal(body.researchAvailable??false,false);
   }
   const web=await route.module.GET(new Request('http://localhost:3000'+route.path));assert.equal(web.status,200);assert.equal(web.headers.get('access-control-allow-origin'),null);
   for(const origin of badOrigins){const denied=await route.module.GET(new Request('http://localhost:3000'+route.path,{headers:{origin}}));assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);}
  }
  const invalid=await foods.GET(new Request('http://localhost:3000/api/foods?limit=0',{headers:{origin:origins[0]}}));assert.equal(invalid.status,400);cors(invalid,origins[0]);
 });
});
test('Toss additions reach the existing queue, deduplicate and preserve validation and quotas',async()=>{
 await configured(async()=>{
  let id;
  for(const origin of [...origins,env.APP_ORIGIN]){
   const response=await additions.POST(request('/api/food-requests',{query:'토스 API 합성재료'},'',origin));assert.equal(response.status,202);cors(response,origin);const body=await response.json();assert.equal(body.accepted,true);if(id)assert.equal(body.id,id);id=body.id;
  }
  for(const origin of badOrigins){const denied=await additions.POST(request('/api/food-requests',{query:'차단 검증 재료'},'',origin));assert.equal(denied.status,403);assert.equal(denied.headers.get('access-control-allow-origin'),null);}
  const missing=await additions.POST(new Request('http://localhost:3000/api/food-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'미접수 검증'})}));assert.equal(missing.status,403);
  for(const body of [{query:'english only'},{query:'쌀밥'},{query:'무효',extra:true}]){
   const response=await additions.POST(request('/api/food-requests',body,'',origins[0]));assert.equal(response.status,body.query==='쌀밥'?409:400);cors(response,origins[0]);
  }
  const malformed=await additions.POST(new Request('http://localhost:3000/api/food-requests',{method:'POST',headers:{origin:origins[0],'content-type':'application/json'},body:'{'}));assert.equal(malformed.status,400);cors(malformed,origins[0]);
  for(let i=0;i<9;i++)assert.equal((await additions.POST(request('/api/food-requests',{query:`토스 추가 합성재료 ${i}`},'',origins[0]))).status,202);
  const limited=await additions.POST(request('/api/food-requests',{query:'토스 한도 초과재료'},'',origins[0]));assert.equal(limited.status,429);cors(limited,origins[0]);
  const login=await session.POST(request('/api/admin/session',{password}));assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
  const list=await admin.GET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie}}));const data=await list.json();assert.equal(data.total,10);const item=data.items.find(item=>item.id===id);assert.equal(item.query,'토스 api 합성재료');assert.equal(item.food,null);assert.equal(item.recipe,null);assert.equal(item.count,1);
  for(const origin of origins){
   const blocked=await admin.POST(request('/api/admin/requests',{id,version:item.version,action:'research'},cookie,origin));assert.equal(blocked.status,403);assert.equal(blocked.headers.get('access-control-allow-origin'),null);
   const adminRead=await admin.GET(new Request('http://localhost:3000/api/admin/requests',{headers:{cookie,origin}}));assert.equal(adminRead.headers.get('access-control-allow-origin'),null);
   assert.equal((await session.POST(request('/api/admin/session',{password},'',origin))).status,403);
  }
 });
});
test('Toss can read configuration errors, and forbidden requests fail before database setup',async()=>{
 await configured(async()=>{
  for(const route of routes){
   const allowed=await route.module[route.method](route.method==='POST'?request(route.path,{query:'합성재료'},'',origins[0]):new Request('http://localhost:3000'+route.path,{headers:{origin:origins[0]}}));assert.equal(allowed.status,503);cors(allowed,origins[0]);
   const blocked=await route.module[route.method](route.method==='POST'?request(route.path,{query:'합성재료'},'',badOrigins[0]):new Request('http://localhost:3000'+route.path,{headers:{origin:badOrigins[0]}}));assert.equal(blocked.status,403);assert.equal(blocked.headers.get('access-control-allow-origin'),null);
  }
 },false);
});
