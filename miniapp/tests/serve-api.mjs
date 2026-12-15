// SYNTHETIC local integration fixture. Never connects to the production DB or an AI provider.
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {FoodRepository,openDatabase} from '../../lib/server/food-repository.ts';
import {AdminRepository} from '../../lib/server/admin-repository.ts';
import {createFoodHandlers} from '../../lib/server/food-http.ts';
import {createAdminHandlers} from '../../lib/server/admin-http.ts';
import {publicApiOptions,publicApiResponse} from '../../lib/server/public-api.ts';

const origin='http://127.0.0.1:3110',dir=await mkdtemp(join(tmpdir(),'fodmap-miniapp-fixture-'));
const env={APP_ORIGIN:origin,FOOD_LOCAL_DB_PATH:dir,FOOD_RESEARCH_RATE_SECRET:'synthetic-miniapp-integration-secret-123456'};
const db=await openDatabase(env),foods=new FoodRepository(db);await foods.initialize(JSON.parse(await readFile(new URL('../../data/foods-seed.json',import.meta.url),'utf8')));
const repository=new AdminRepository(foods);await repository.initialize();let providerCalls=0;
const food=createFoodHandlers({repository:foods}),admin=createAdminHandlers({repository,env,transport:async()=>{providerCalls++;throw Error('fixture provider must not run');}});
const server=createServer(async(incoming,outgoing)=>{
  try{
    const url=new URL(incoming.url,origin);let size=0;const chunks=[];
    for await(const chunk of incoming){size+=chunk.length;if(size>2048)throw Error('body_too_large');chunks.push(chunk);}
    const request=new Request(url,{method:incoming.method,headers:incoming.headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
    const method=url.pathname==='/api/food-requests'?'POST':'GET';let response;
    if(url.pathname==='/__test/state')response=Response.json({...await repository.list(0),providerCalls});
    else if(!['/api/foods','/api/menus','/api/food-requests'].includes(url.pathname))response=new Response(null,{status:404});
    else if(incoming.method==='OPTIONS')response=publicApiOptions(request,env,method);
    else if(incoming.method!==method)response=new Response(null,{status:405});
    else response=await publicApiResponse(request,env,()=>url.pathname==='/api/foods'?food.GET(request):url.pathname==='/api/menus'?admin.menusGET():admin.requestsPOST(request));
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));outgoing.end(Buffer.from(await response.arrayBuffer()));
  }catch{outgoing.writeHead(400,{'Content-Type':'application/json'});outgoing.end('{"message":"Synthetic fixture request failed"}');}
});
await new Promise(resolve=>server.listen(3110,'127.0.0.1',resolve));console.log('SYNTHETIC integration API ready at '+origin);
let stopping=false;
async function stop(){if(stopping)return;stopping=true;await new Promise(resolve=>server.close(resolve));await db.close();await rm(dir,{recursive:true,force:true});}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
