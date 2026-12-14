import type {Environment} from './food-repository';
import type {AdminRepository} from './admin-repository';
import {readBounded,researchFood,type ProviderFetch} from './food-provider';
import {reviewedFood} from './admin-validation';
import {generateRecipe} from './recipe-provider';
import {PaidLimitError} from './admin-quota';
import {authConfigured,clientIdentity,passwordVersion,sameSiteRequest,sessionCookie,sessionToken,verifyPassword} from './admin-auth';

const failures={invalid_request:[400,'입력 내용을 확인해 주세요.'],unauthorized:[401,'관리자 로그인이 필요합니다.'],forbidden:[403,'허용되지 않은 요청입니다.'],rate_limited:[429,'요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.'],configuration_required:[503,'서버 설정이 필요합니다.'],already_exists:[409,'이미 등록된 식품입니다. 다시 검색해 주세요.'],not_found:[404,'요청을 찾을 수 없습니다.'],conflict:[409,'다른 작업으로 내용이 변경되었습니다. 목록을 새로고침해 주세요.'],provider_failed:[502,'조사 또는 생성 결과를 검증하지 못했습니다. 다시 시도해 주세요.']} as const;
type Failure=keyof typeof failures;
export const adminJson=(body:unknown,status=200,headers:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export function adminError(error:unknown):Response {
 if(error instanceof PaidLimitError){
  const unit=error.scope==='hour'?'시간당':'하루';
  return adminJson({error:'rate_limited',message:`웹 조사·레시피 생성의 ${unit} ${error.limit}회 한도에 도달했습니다.`,scope:error.scope,limit:error.limit,retryAt:error.retryAt},429,{'Retry-After':String(Math.max(1,Math.ceil((Date.parse(error.retryAt)-Date.now())/1000)))});
 }
 const key=error instanceof Error&&error.message==='invalid_query'?'invalid_request':error instanceof Error&&Object.hasOwn(failures,error.message)?error.message as Failure:'configuration_required';
 const [status,message]=failures[key];return adminJson({error:key,message},status);
}
export async function jsonBody(request:Request,max=16384):Promise<Record<string,unknown>>{
 try {
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new Error();
  const value:unknown=JSON.parse(await readBounded(request.body,max));
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error();return value as Record<string,unknown>;
 }catch{throw new Error('invalid_request');}
}
export function createAdminHandlers({repository,env,transport}:{repository:AdminRepository;env:Environment;transport?:ProviderFetch}) {
 async function authenticated(request:Request):Promise<boolean>{return authConfigured(env)&&await repository.validSession(sessionToken(request),passwordVersion(env));}
 function origin(request:Request){if(!sameSiteRequest(request,env))throw new Error('forbidden');}
 async function protect(request:Request,write=false){if(!await authenticated(request))throw new Error('unauthorized');if(write)origin(request);}
 return {
  async sessionGET(request:Request){try{return adminJson({authenticated:await authenticated(request),configured:authConfigured(env)});}catch(error){return adminError(error);}},
  async sessionPOST(request:Request){try{
   origin(request);if(!authConfigured(env))throw new Error('configuration_required');
   const data=await jsonBody(request,2048);if(Object.keys(data).length!==1||typeof data.password!=='string'||!data.password||data.password.length>256)throw new Error('invalid_request');
   await repository.limit(`login:${clientIdentity(request,env)}`,10,900);await repository.limit('login:global',100,900);
   if(!await verifyPassword(data.password,env.ADMIN_PASSWORD_HASH!))throw new Error('unauthorized');
   const previous=sessionToken(request);if(previous)await repository.logout(previous);
   const token=await repository.createSession(passwordVersion(env));return adminJson({authenticated:true},200,{'Set-Cookie':sessionCookie(token,env)});
  }catch(error){return adminError(error);}},
  async sessionDELETE(request:Request){try{origin(request);await repository.logout(sessionToken(request));return adminJson({authenticated:false},200,{'Set-Cookie':sessionCookie('',env,true)});}catch(error){return adminError(error);}},
  async requestsPOST(request:Request){try{
   origin(request);const data=await jsonBody(request,1024);
   if(Object.keys(data).length!==1||typeof data.query!=='string'||!/[가-힣]/u.test(data.query))throw new Error('invalid_request');
   const id=await repository.request(data.query,clientIdentity(request,env));return adminJson({accepted:true,id},202);
  }catch(error){return adminError(error);}},
  async requestsGET(request:Request){try{
   await protect(request);const offset=Number(new URL(request.url).searchParams.get('offset')??0);
   if(!Number.isSafeInteger(offset)||offset<0||offset>100000)throw new Error('invalid_request');
   const paidUsage=await repository.paidUsage(paidLimit(env.FOOD_RESEARCH_DAILY_LIMIT,10),paidLimit(env.FOOD_RESEARCH_IP_HOURLY_LIMIT,3));
   return adminJson({...await repository.list(offset),offset,foods:await repository.lowFoods(),paidUsage,researchAvailable:!!env.OPENAI_API_KEY&&!!env.OPENAI_MODEL});
  }catch(error){return adminError(error);}},
  async actionPOST(request:Request){try{
   await protect(request,true);
   const data=await jsonBody(request);
   if(typeof data.id!=='string'||data.id.length>80||!Number.isSafeInteger(data.version)||Number(data.version)<1)throw new Error('invalid_request');
   const id=data.id,version=Number(data.version);
   if(data.action==='research'){
    if(!env.OPENAI_API_KEY||!env.OPENAI_MODEL)throw new Error('configuration_required');
    const daily=paidLimit(env.FOOD_RESEARCH_DAILY_LIMIT,10),hourly=paidLimit(env.FOOD_RESEARCH_IP_HOURLY_LIMIT,3);
    const {item,token}=await repository.beginWork(id,version,'food',daily,hourly);
    try{return adminJson({item:await repository.finishFood(id,token,await researchFood(item.query,env,transport))});}
    catch(error){await repository.failWork(id,token).catch(()=>{});throw new Error(error instanceof Error&&error.message==='conflict'?'conflict':'provider_failed');}
   }
   if(data.action==='saveFood'){
    const item=await repository.get(id);if(!item.food)throw new Error('conflict');
    return adminJson({item:await repository.saveFood(id,version,reviewedFood(data.food,item.food))});
   }
   if(data.action==='approve'){
    const item=await repository.get(id);if(!item.food)throw new Error('conflict');
    return adminJson({item:await repository.approve(id,version,data.food?reviewedFood(data.food,item.food):undefined)});
   }
   if(data.action==='reject')return adminJson({item:await repository.reject(id,version)});
   if(data.action==='generateRecipe'){
    if(!env.OPENAI_API_KEY||!env.OPENAI_MODEL)throw new Error('configuration_required');
    const {item,token}=await repository.beginWork(id,version,'recipe',paidLimit(env.FOOD_RESEARCH_DAILY_LIMIT,10),paidLimit(env.FOOD_RESEARCH_IP_HOURLY_LIMIT,3));
    try{
     const recipe=await generateRecipe(item.food!,await repository.lowFoods(),env,transport);
     return adminJson({item:await repository.finishRecipe(id,token,recipe)});
    }catch(error){await repository.failWork(id,token).catch(()=>{});throw new Error(error instanceof Error&&error.message==='conflict'?'conflict':'provider_failed');}
   }
   if(data.action==='saveRecipe'||data.action==='publishRecipe')return adminJson({item:await repository.saveRecipe(id,version,data.recipe,data.action==='publishRecipe')});
   throw new Error('invalid_request');
  }catch(error){return adminError(error);}},
  async menusGET(){try{return adminJson(await repository.published());}catch(error){return adminError(error);}},
 };
}
function paidLimit(value:string|undefined,fallback:number):number{
 if(value===undefined)return fallback;
 if(!/^\d+$/.test(value)||Number(value)<1||Number(value)>1000)throw new Error('configuration_required');return Number(value);
}
