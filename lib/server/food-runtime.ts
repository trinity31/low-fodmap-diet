import seeds from '../../data/foods-seed.json';
import type {FoodRecord} from '../food-types';
import {FoodRepository,openDatabase,type Database,type Environment} from './food-repository';
import {createFoodHandlers,errorResponse} from './food-http';
import {AdminRepository} from './admin-repository';
import {createAdminHandlers,adminError} from './admin-http';
import {publicApiResponse,publicApiOptions} from './public-api';

type Runtime={db:Database;handlers:ReturnType<typeof createFoodHandlers>;admin:ReturnType<typeof createAdminHandlers>};
let pending:Promise<Runtime>|undefined;
let pendingImages:Promise<Pick<Runtime,'db'|'admin'>>|undefined;
// Explicit allowlist: never inspect unrelated operator credentials/configuration.
function environment():Environment {
 const names=['DATABASE_URL','FOOD_LOCAL_DB_PATH','VERCEL','OPENAI_API_KEY','OPENAI_MODEL','OPENAI_IMAGE_MODEL','FOOD_RESEARCH_RATE_SECRET','APP_ORIGIN','ADMIN_PASSWORD_HASH'];
 return Object.fromEntries(names.map(name=>[name,process.env[name]]));
}
async function getRuntime():Promise<Runtime> {
 if(!pending)pending=(async()=>{
  const env=environment();const db=await openDatabase(env);
  try {const repository=new FoodRepository(db);await repository.initialize(seeds as FoodRecord[]);const admin=new AdminRepository(repository);await admin.initialize();return {db,handlers:createFoodHandlers({repository}),admin:createAdminHandlers({repository:admin,env})};}
  catch(error){await db.close().catch(()=>{});throw error;}
 })().catch(error=>{pending=undefined;throw error;});
 return pending;
}
async function getImageRuntime():Promise<Pick<Runtime,'db'|'admin'>>{
 const env=environment();
 // Local PGlite shares its single engine. Production image reads never seed the catalog.
 if(!env.DATABASE_URL)return getRuntime();
 if(!pendingImages)pendingImages=(async()=>{const db=await openDatabase(env);return {db,admin:createAdminHandlers({repository:new AdminRepository(new FoodRepository(db)),env})};})().catch(error=>{pendingImages=undefined;throw error;});
 return pendingImages;
}
export async function handleAdminRequest(method:keyof ReturnType<typeof createAdminHandlers>,request:Request):Promise<Response>{
 try{const runtime=await (method==='imageGET'||method==='imagePreviewGET'?getImageRuntime():getRuntime());return await runtime.admin[method](request);}catch(error){return adminError(error);}
}
export async function handleFoodRequest(method:'GET'|'POST',request:Request):Promise<Response> {
 try{return await (await getRuntime()).handlers[method](request);}catch{return errorResponse('configuration_required');}
}
export function handlePublicRequest(action:'foodsGET'|'menusGET'|'requestsPOST',request:Request):Promise<Response>{
 return publicApiResponse(request,environment(),()=>action==='foodsGET'?handleFoodRequest('GET',request):handleAdminRequest(action,request));
}
export function handlePublicOptions(method:'GET'|'POST',request:Request):Response{
 return publicApiOptions(request,environment(),method);
}
/** Explicit lifecycle shutdown, also used by local persistence tests. Never exposed as an HTTP operation. */
export async function closeFoodRuntime():Promise<void> {
 const current=pending,images=pendingImages;pending=undefined;pendingImages=undefined;
 await Promise.all([current,images].filter(Boolean).map(async runtime=>{await (await runtime!).db.close();}));
}
