import seeds from '../../data/foods-seed.json';
import type {FoodRecord} from '../food-types';
import {FoodRepository,openDatabase,type Database,type Environment} from './food-repository';
import {createFoodHandlers,errorResponse} from './food-http';
import {AdminRepository} from './admin-repository';
import {createAdminHandlers,adminError} from './admin-http';

type Runtime={db:Database;handlers:ReturnType<typeof createFoodHandlers>;admin:ReturnType<typeof createAdminHandlers>};
let pending:Promise<Runtime>|undefined;
// Explicit allowlist: never inspect unrelated operator credentials/configuration.
function environment():Environment {
 const names=['DATABASE_URL','FOOD_LOCAL_DB_PATH','VERCEL','OPENAI_API_KEY','OPENAI_MODEL','FOOD_RESEARCH_RATE_SECRET','APP_ORIGIN','FOOD_RESEARCH_DAILY_LIMIT','FOOD_RESEARCH_IP_HOURLY_LIMIT','ADMIN_PASSWORD_HASH'];
 return Object.fromEntries(names.map(name=>[name,process.env[name]]));
}
async function getRuntime():Promise<Runtime> {
 if(!pending)pending=(async()=>{
  const env=environment();const db=await openDatabase(env);
  try {const repository=new FoodRepository(db);await repository.initialize(seeds as FoodRecord[]);const admin=new AdminRepository(repository);await admin.initialize();return {db,handlers:createFoodHandlers({repository,env}),admin:createAdminHandlers({repository:admin,env})};}
  catch(error){await db.close().catch(()=>{});throw error;}
 })().catch(error=>{pending=undefined;throw error;});
 return pending;
}
export async function handleAdminRequest(method:keyof ReturnType<typeof createAdminHandlers>,request:Request):Promise<Response>{
 try{return await (await getRuntime()).admin[method](request);}catch(error){return adminError(error);}
}
export async function handleFoodRequest(method:'GET'|'POST',request:Request):Promise<Response> {
 try{return await (await getRuntime()).handlers[method](request);}catch{return errorResponse('configuration_required');}
}
/** Explicit lifecycle shutdown, also used by local persistence tests. Never exposed as an HTTP operation. */
export async function closeFoodRuntime():Promise<void> {
 const current=pending;pending=undefined;
 if(current)await (await current).db.close();
}
