import type {Environment} from './food-repository';
import {sameSiteRequest} from './admin-auth';

// Only this registered miniapp may call the public API across origins.
const tossOrigins=new Set(['https://low-fodmap-diet.apps.tossmini.com','https://low-fodmap-diet.private-apps.tossmini.com']);
export function publicRequestOrigin(request:Request,env:Environment):boolean{
 return tossOrigins.has(request.headers.get('origin')??'')||sameSiteRequest(request,env);
}

function denied():Response{
 return Response.json({error:'forbidden',message:'허용되지 않은 요청입니다.'},{status:403,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'}});
}
export async function publicApiResponse(request:Request,env:Environment,handler:()=>Promise<Response>):Promise<Response>{
 const origin=request.headers.get('origin');
 // Origin-free reads remain public; writes still require an allowed browser origin.
 if((origin!==null||!['GET','HEAD'].includes(request.method))&&!publicRequestOrigin(request,env))return denied();
 const response=await handler(),headers=new Headers(response.headers);
 headers.append('Vary','Origin');
 if(origin!==null)headers.set('Access-Control-Allow-Origin',origin);
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
export function publicApiOptions(request:Request,env:Environment,method:'GET'|'POST'):Response{
 const requestedHeaders=request.headers.get('access-control-request-headers');
 const validHeaders=requestedHeaders===null||requestedHeaders.split(',').every(header=>header.trim().toLowerCase()==='content-type');
 if(!publicRequestOrigin(request,env)||request.headers.get('access-control-request-method')!==method||!validHeaders)return denied();
 return new Response(null,{status:204,headers:{
  'Access-Control-Allow-Origin':request.headers.get('origin')!,
  'Access-Control-Allow-Methods':`${method}, OPTIONS`,
  'Access-Control-Allow-Headers':'Content-Type',
  'Access-Control-Max-Age':'600',
  'Cache-Control':'no-store',
  'Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
 }});
}
