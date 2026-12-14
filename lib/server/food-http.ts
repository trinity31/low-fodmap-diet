import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import {FoodRepository,normalizeQuery,type Environment} from './food-repository';
import {researchFood,readBounded,type ProviderFetch} from './food-provider';
import type {FoodRecord} from '../food-types';

const errors = {
 invalid_request:[400,'입력 형식을 확인해 주세요.'], forbidden:[403,'같은 사이트에서만 요청할 수 있습니다.'],
 research_busy:[409,'이미 조사 중이거나 재시도 대기 중입니다. 잠시 후 확인해 주세요.'],
 rate_limited:[429,'조사 한도에 도달했습니다. 나중에 다시 시도해 주세요.'],
 configuration_required:[503,'데이터베이스 또는 웹 조사 설정이 필요합니다.'],
 provider_failed:[502,'웹 조사 결과를 검증할 수 없습니다. 잠시 후 다시 시도해 주세요.'],
} as const;
export type ErrorCode=keyof typeof errors;
export function errorResponse(code:ErrorCode):Response {const [status,message]=errors[code];return Response.json({error:code,message},{status,headers:{'Cache-Control':'no-store'}});}
export function researchAvailable(env:Environment):boolean {
 try{quotaLimit(env.FOOD_RESEARCH_DAILY_LIMIT,10);quotaLimit(env.FOOD_RESEARCH_IP_HOURLY_LIMIT,3);}catch{return false;}
 const originReady=env.APP_ORIGIN?validOrigin(env.APP_ORIGIN,!!env.VERCEL):!env.VERCEL&&!!env.FOOD_LOCAL_DB_PATH;
 return !!(env.OPENAI_API_KEY?.trim() && env.OPENAI_MODEL?.trim() && env.FOOD_RESEARCH_RATE_SECRET && env.FOOD_RESEARCH_RATE_SECRET.length>=32 && originReady);
}
function validOrigin(value:string|undefined,deployed:boolean):boolean {
 if(!value)return false;
 try{const url=new URL(value);return value===url.origin&&!url.username&&!url.password&&(url.protocol==='https:'||(!deployed&&url.protocol==='http:'));}catch{return false;}
}
function sameOrigin(request:Request,env:Environment):boolean {
 const origin=request.headers.get('origin');
 if(env.APP_ORIGIN)return validOrigin(env.APP_ORIGIN,!!env.VERCEL)&&origin===env.APP_ORIGIN;
 if(!env.VERCEL&&env.FOOD_LOCAL_DB_PATH){const url=new URL(request.url);return ['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&origin===url.origin;}
 return false;
}
function quota(request:Request,env:Environment) {
 const now=new Date().toISOString();
 // Trust Vercel's edge-owned IP header only on Vercel; other hosts share a restrictive bucket.
 const supplied=env.VERCEL?request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim():undefined;
 const ip=supplied&&isIP(supplied)?supplied:'unidentified';
 const hash=createHmac('sha256',env.FOOD_RESEARCH_RATE_SECRET!).update(ip).digest('hex');
 const daily=quotaLimit(env.FOOD_RESEARCH_DAILY_LIMIT,10),hourly=quotaLimit(env.FOOD_RESEARCH_IP_HOURLY_LIMIT,3);
 return {buckets:[{key:`day:${now.slice(0,10)}`,limit:daily},{key:`ip:${now.slice(0,13)}:${hash}`,limit:hourly}]};
}
function quotaLimit(value:string|undefined,fallback:number) {
 if(value===undefined)return fallback;
 if(!/^\d+$/.test(value)||Number(value)<1||Number(value)>1000)throw new Error('configuration_required');
 return Number(value);
}
function integer(value:string|null,fallback:number,max:number):number {
 if(value===null)return fallback;
 if(!/^\d+$/.test(value))throw new Error('invalid_request');const n=Number(value);if(!Number.isSafeInteger(n)||n>max)throw new Error('invalid_request');return n;
}
export function createFoodHandlers({repository,env,transport}:{repository:FoodRepository;env:Environment;transport?:ProviderFetch}) {
 return {
  async GET(request:Request):Promise<Response> {
   try {const url=new URL(request.url);const limit=integer(url.searchParams.get('limit'),50,1000);const offset=integer(url.searchParams.get('offset'),0,1000000);if(!limit)return errorResponse('invalid_request');
    const q=url.searchParams.get('q')??'';if(q.trim())normalizeQuery(q);
    const data=await repository.list(q,limit,offset);return Response.json({...data,researchAvailable:researchAvailable(env)},{headers:{'Cache-Control':'no-store'}});
   }catch(error){return errorResponse(error instanceof Error && ['invalid_request','invalid_query'].includes(error.message)?'invalid_request':'configuration_required');}
  },
  async POST(request:Request):Promise<Response> {
   if(!sameOrigin(request,env))return errorResponse('forbidden');
   let query:string;
   try {if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return errorResponse('invalid_request');
    const data=JSON.parse(await readBounded(request.body,1024));if(!data||Object.keys(data).length!==1||typeof data.query!=='string')return errorResponse('invalid_request');query=normalizeQuery(data.query);
   }catch{return errorResponse('invalid_request');}
   try {const cached=await repository.find(query);if(cached)return Response.json({food:cached,source:'database',created:false},{headers:{'Cache-Control':'no-store'}});}catch{return errorResponse('configuration_required');}
   if(!researchAvailable(env))return errorResponse('configuration_required');
   try {const cached=await repository.claim(query,quota(request,env));if(cached)return Response.json({food:cached,source:'database',created:false},{headers:{'Cache-Control':'no-store'}});}
   catch(error){return errorResponse(error instanceof Error&&error.message==='research_busy'?'research_busy':error instanceof Error&&error.message==='rate_limited'?'rate_limited':'configuration_required');}
   let food:FoodRecord;
   try{food=await researchFood(query,env,transport);}catch{await repository.fail(query).catch(()=>{});return errorResponse('provider_failed');}
   try {
    await repository.complete(query,food);
    return Response.json({food,source:'web',created:true},{headers:{'Cache-Control':'no-store'}});
   }catch(error){await repository.fail(query).catch(()=>{});return errorResponse(error instanceof Error&&error.message==='research_busy'?'research_busy':'configuration_required');}
  },
 };
}
