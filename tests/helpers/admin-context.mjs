import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {FoodRepository,openDatabase} from '../../lib/server/food-repository.ts';
import {AdminRepository} from '../../lib/server/admin-repository.ts';
import {createAdminHandlers} from '../../lib/server/admin-http.ts';
import {hashPassword} from '../../lib/server/admin-auth.ts';
import {env,seed} from './food-fixtures.mjs';
export const password='synthetic-admin-password';
export const request=(path,body,cookie='',origin='http://localhost:3000')=>new Request(`http://localhost:3000${path}`,{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify(body)});
export async function setup(transport,overrides={}){
 const dir=await mkdtemp(join(tmpdir(),'fodmap-admin-http-'));const db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
 const foods=new FoodRepository(db);await foods.initialize([seed]);const repository=new AdminRepository(foods);await repository.initialize();
 const config={...env,ADMIN_PASSWORD_HASH:await hashPassword(password),...overrides};
 const handlers=createAdminHandlers({repository,env:config,transport});
 return {db,foods,repository,handlers,config,async login(){const r=await handlers.sessionPOST(request('/api/admin/session',{password}));return r.headers.get('set-cookie').split(';')[0];},async close(){await db.close();await rm(dir,{recursive:true,force:true});}};
}
