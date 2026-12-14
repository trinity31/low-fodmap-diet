import {createHash,createHmac,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
import type {Environment} from './food-repository';

export const ADMIN_COOKIE='fodmap_admin';
export const SESSION_SECONDS=8*60*60;
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));
export async function hashPassword(password:string):Promise<string> {
 if(password.length<16||password.length>256)throw new Error('password_length');
 const salt=randomBytes(16).toString('hex');
 return `scrypt$${salt}$${(await derive(password,salt)).toString('hex')}`;
}
export function authConfigured(env:Environment):boolean {
 return /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(env.ADMIN_PASSWORD_HASH??'')&&!!env.FOOD_RESEARCH_RATE_SECRET&&env.FOOD_RESEARCH_RATE_SECRET.length>=32;
}
export async function verifyPassword(password:string,hash:string):Promise<boolean> {
 if(password.length>256||!/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(hash))return false;
 const [,salt,expected]=hash.split('$');
 return timingSafeEqual(await derive(password,salt),Buffer.from(expected,'hex'));
}
export const sessionDigest=(token:string)=>createHash('sha256').update(token).digest('hex');
export const passwordVersion=(env:Environment)=>sessionDigest(env.ADMIN_PASSWORD_HASH??'');
export function sessionToken(request:Request):string {
 const token=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length+1)??'';
 return /^[a-f0-9]{64}$/.test(token)?token:'';
}
export function sessionCookie(token:string,env:Environment,clear=false):string {
 return `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear?0:SESSION_SECONDS}${env.VERCEL||env.APP_ORIGIN?.startsWith('https:')?'; Secure':''}`;
}
export function sameSiteRequest(request:Request,env:Environment):boolean {
 const expected=env.APP_ORIGIN;
 if(expected) {
  try {const u=new URL(expected);return expected===u.origin&&(u.protocol==='https:'||(!env.VERCEL&&u.protocol==='http:'))&&request.headers.get('origin')===expected;}catch{return false;}
 }
 const u=new URL(request.url);
 return !env.VERCEL&&!!env.FOOD_LOCAL_DB_PATH&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)&&request.headers.get('origin')===u.origin;
}
export function clientIdentity(request:Request,env:Environment):string {
 if(!env.FOOD_RESEARCH_RATE_SECRET||env.FOOD_RESEARCH_RATE_SECRET.length<32)throw new Error('configuration_required');
 const forwarded=env.VERCEL?request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim():undefined;
 const ip=forwarded&&isIP(forwarded)?forwarded:'shared-local';
 return createHmac('sha256',env.FOOD_RESEARCH_RATE_SECRET).update(ip).digest('hex');
}
