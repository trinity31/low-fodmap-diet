import {randomBytes,randomUUID} from 'node:crypto';
import {FoodRepository,normalizeQuery,type Queryable} from './food-repository';
import {sessionDigest,SESSION_SECONDS} from './admin-auth';
import type {AdminFoodRequest,PaidUsage} from '../admin-types';
import {paidWindows,PaidLimitError} from './admin-quota';
import type {FoodRecord} from '../food-types';
import type {Menu} from '../types';
import {recipeDraft} from '../recipe-validation';

type Row={id:string;query:string;request_count:number;status:AdminFoodRequest['status'];version:number;created_at:Date;updated_at:Date;food:AdminFoodRequest['food'];approved_food_id:string|null;recipe:AdminFoodRequest['recipe'];recipe_published:boolean;lease_until:Date|null;lease_kind:string|null};
const dto=(r:Row):AdminFoodRequest=>({id:r.id,query:r.query,count:r.request_count,status:r.status,version:r.version,createdAt:r.created_at.toISOString(),updatedAt:r.updated_at.toISOString(),food:r.food,approvedFoodId:r.approved_food_id,recipe:r.recipe,recipePublished:r.recipe_published,generating:r.lease_kind==='recipe'&&!!r.lease_until&&r.lease_until.getTime()>Date.now(),processing:!!r.lease_until&&r.lease_until.getTime()>Date.now()});

export class AdminRepository {
 constructor(readonly foods:FoodRepository){}
 get db(){return this.foods.db;}
 async initialize(){
  await this.db.transaction(async tx=>{
  await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
  await tx.query(`CREATE TABLE IF NOT EXISTS fodmap_requests (
   id TEXT PRIMARY KEY,query TEXT UNIQUE NOT NULL,request_count INTEGER NOT NULL DEFAULT 1,
   status TEXT NOT NULL DEFAULT 'pending',version INTEGER NOT NULL DEFAULT 1,
   created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
   food JSONB,approved_food_id TEXT REFERENCES fodmap_foods(id),recipe JSONB,recipe_published BOOLEAN NOT NULL DEFAULT FALSE,
   lease_token TEXT,lease_kind TEXT,lease_until TIMESTAMPTZ)`);
  await tx.query('CREATE TABLE IF NOT EXISTS fodmap_admin_sessions (token_hash TEXT PRIMARY KEY,password_version TEXT NOT NULL,expires_at TIMESTAMPTZ NOT NULL)');
  await tx.query('CREATE TABLE IF NOT EXISTS fodmap_admin_limits (key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at TIMESTAMPTZ NOT NULL)');
  });
 }
 async limit(key:string,max:number,seconds:number,tx?:Queryable):Promise<void>{
  const connection=tx??this.db;
  const r=await connection.query(`INSERT INTO fodmap_admin_limits(key,count,expires_at) VALUES($1,1,CURRENT_TIMESTAMP+$3*INTERVAL '1 second')
   ON CONFLICT(key) DO UPDATE SET count=CASE WHEN fodmap_admin_limits.expires_at<CURRENT_TIMESTAMP THEN 1 ELSE fodmap_admin_limits.count+1 END,
   expires_at=CASE WHEN fodmap_admin_limits.expires_at<CURRENT_TIMESTAMP THEN EXCLUDED.expires_at ELSE fodmap_admin_limits.expires_at END
   WHERE fodmap_admin_limits.expires_at<CURRENT_TIMESTAMP OR fodmap_admin_limits.count<$2 RETURNING key`,[key,max,seconds]);
  if(!r.rows.length)throw new Error('rate_limited');
 }
 async createSession(version:string):Promise<string>{
  const token=randomBytes(32).toString('hex');
  await this.db.query('DELETE FROM fodmap_admin_sessions WHERE expires_at<CURRENT_TIMESTAMP');
  await this.db.query('INSERT INTO fodmap_admin_sessions(token_hash,password_version,expires_at) VALUES($1,$2,CURRENT_TIMESTAMP+$3*INTERVAL \'1 second\')',[sessionDigest(token),version,SESSION_SECONDS]);
  return token;
 }
 async validSession(token:string,version:string):Promise<boolean>{
  if(!/^[a-f0-9]{64}$/.test(token))return false;
  const r=await this.db.query('SELECT token_hash FROM fodmap_admin_sessions WHERE token_hash=$1 AND password_version=$2 AND expires_at>CURRENT_TIMESTAMP',[sessionDigest(token),version]);
  return r.rows.length===1;
 }
 async logout(token:string){await this.db.query('DELETE FROM fodmap_admin_sessions WHERE token_hash=$1',[sessionDigest(token)]);}
 async request(input:string,identity:string):Promise<string>{
  const query=normalizeQuery(input);
  return this.db.transaction(async tx=>{
   await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
   await tx.query('DELETE FROM fodmap_admin_limits WHERE expires_at<CURRENT_TIMESTAMP');
   const vote=`vote:${identity}:${query}`;
   const voted=await tx.query('SELECT key FROM fodmap_admin_limits WHERE key=$1',[vote]);
   const found=await tx.query<Row>('SELECT * FROM fodmap_requests WHERE query=$1',[query]);
   if(voted.rows.length&&found.rows.length)return found.rows[0].id;
   if((await this.foods.list(query,1,0,tx)).total>0)throw new Error('already_exists');
   await this.limit(`request:${identity}`,10,86400,tx);
   await this.limit('request:global',100,86400,tx);
   await this.limit(vote,1,86400,tx);
   const id=found.rows[0]?.id??randomUUID();
   await tx.query(`INSERT INTO fodmap_requests(id,query) VALUES($1,$2) ON CONFLICT(query)
    DO UPDATE SET request_count=fodmap_requests.request_count+1 RETURNING id`,[id,query]);
   return id;
  });
 }
 async list(offset:number){
  const r=await this.db.query<Row>('SELECT * FROM fodmap_requests ORDER BY created_at DESC,id LIMIT 50 OFFSET $1',[offset]);
  const count=await this.db.query<{count:string}>('SELECT COUNT(*) AS count FROM fodmap_requests');
  return {items:r.rows.map(dto),total:Number(count.rows[0].count)};
 }
 async get(id:string,tx:Queryable=this.db):Promise<AdminFoodRequest>{
  const r=await tx.query<Row>('SELECT * FROM fodmap_requests WHERE id=$1',[id]);
  if(!r.rows[0])throw new Error('not_found');return dto(r.rows[0]);
 }
 async change(id:string,version:number,fn:(item:AdminFoodRequest,tx:Queryable)=>Promise<void>){
  return this.db.transaction(async tx=>{
   await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
   const item=await this.get(id,tx);
   if(item.version!==version||item.processing)throw new Error('conflict');
   await fn(item,tx);return this.get(id,tx);
  });
 }
 async saveFood(id:string,version:number,food:FoodRecord){
  return this.change(id,version,async(item,tx)=>{
   if(item.approvedFoodId||!item.food||item.food.id!==food.id)throw new Error('conflict');
   await tx.query("UPDATE fodmap_requests SET food=$2::jsonb,status='review',version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1",[id,JSON.stringify(food)]);
  });
 }
 async approve(id:string,version:number,reviewed?:FoodRecord){
  return this.change(id,version,async(item,tx)=>{
   if(item.status!=='review'||!item.food||item.approvedFoodId)throw new Error('conflict');
   const food=reviewed??item.food;if(food.id!==item.food.id)throw new Error('conflict');
   await this.foods.insertReviewed(item.query,food,tx);
   await tx.query("UPDATE fodmap_requests SET status='approved',approved_food_id=$2,food=$3::jsonb,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1",[id,food.id,JSON.stringify(food)]);
  });
 }
 async reject(id:string,version:number){
  return this.change(id,version,async(item,tx)=>{
   if(item.approvedFoodId)throw new Error('conflict');
   await tx.query("UPDATE fodmap_requests SET status='rejected',version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1",[id]);
  });
 }
 async beginWork(id:string,version:number,kind:'food'|'recipe',daily:number,hourly:number){
  const token=randomUUID();
  const item=await this.change(id,version,async(item,tx)=>{
   if(kind==='food'?!!item.approvedFoodId:(!item.approvedFoodId||item.food?.fodmap!=='저포드맵'||item.recipePublished))throw new Error('conflict');
   const windows=paidWindows();
   for(const [scope,max,seconds] of [['day',daily,86400],['hour',hourly,3600]] as const){
    try{await this.limit(windows[scope].key,max,seconds,tx);}
    catch(error){if(error instanceof Error&&error.message==='rate_limited')throw new PaidLimitError(scope,max,windows[scope].resetsAt);throw error;}
   }
   await tx.query("UPDATE fodmap_requests SET lease_token=$2,lease_kind=$3,lease_until=CURRENT_TIMESTAMP+INTERVAL '120 seconds',status=CASE WHEN $3='food' THEN 'researching' ELSE status END,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1",[id,token,kind]);
  });
  return {item,token};
 }
 async paidUsage(daily:number,hourly:number):Promise<PaidUsage>{
  const windows=paidWindows();
  const r=await this.db.query<{key:string;count:number}>('SELECT key,count FROM fodmap_admin_limits WHERE key=ANY($1::text[]) AND expires_at>CURRENT_TIMESTAMP',[[windows.day.key,windows.hour.key]]);
  const counts=new Map(r.rows.map(row=>[row.key,row.count]));
  return {hour:{used:counts.get(windows.hour.key)??0,limit:hourly,resetsAt:windows.hour.resetsAt},day:{used:counts.get(windows.day.key)??0,limit:daily,resetsAt:windows.day.resetsAt}};
 }
 async finishFood(id:string,token:string,food:FoodRecord){
  const r=await this.db.query("UPDATE fodmap_requests SET food=$3::jsonb,status='review',lease_token=NULL,lease_kind=NULL,lease_until=NULL,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1 AND lease_token=$2 RETURNING id",[id,token,JSON.stringify(food)]);
  if(!r.rows.length)throw new Error('conflict');return this.get(id);
 }
 async failWork(id:string,token:string){
  await this.db.query("UPDATE fodmap_requests SET status=CASE WHEN approved_food_id IS NOT NULL THEN 'approved' WHEN food IS NOT NULL THEN 'review' ELSE 'pending' END,lease_token=NULL,lease_kind=NULL,lease_until=NULL,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1 AND lease_token=$2",[id,token]);
 }
 async lowFoods():Promise<FoodRecord[]>{
  const r=await this.db.query<{record:FoodRecord}>("SELECT record FROM fodmap_foods WHERE record->>'fodmap'='저포드맵' ORDER BY record->>'name'");return r.rows.map(row=>row.record);
 }
 async finishRecipe(id:string,token:string,recipe:Menu){
  const r=await this.db.query('UPDATE fodmap_requests SET recipe=$3::jsonb,recipe_published=FALSE,lease_token=NULL,lease_kind=NULL,lease_until=NULL,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1 AND lease_token=$2 RETURNING id',[id,token,JSON.stringify(recipe)]);
  if(!r.rows.length)throw new Error('conflict');return this.get(id);
 }
 async saveRecipe(id:string,version:number,value:unknown,publish=false){
  return this.change(id,version,async(item,tx)=>{
   if(!item.approvedFoodId||item.food?.fodmap!=='저포드맵'||!item.recipe||item.recipePublished)throw new Error('conflict');
   // Re-read classifications inside the publication transaction, not from browser choices.
   const r=await tx.query<{record:FoodRecord}>("SELECT record FROM fodmap_foods WHERE record->>'fodmap'='저포드맵'");
   const recipe=recipeDraft(value,r.rows.map(row=>row.record),item.approvedFoodId,item.recipe.id);
   await tx.query('UPDATE fodmap_requests SET recipe=$2::jsonb,recipe_published=$3,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1',[id,JSON.stringify(recipe),publish]);
  });
 }
 async published(){
  const r=await this.db.query<{recipe:Menu}>('SELECT recipe FROM fodmap_requests WHERE recipe_published=TRUE ORDER BY created_at,id');
  const items=r.rows.map(row=>row.recipe),ids=[...new Set(items.flatMap(item=>item.ingredients.map(ingredient=>ingredient.id)))];
  return {items,foods:await this.foods.records(ids)};
 }
}
