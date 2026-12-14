import {randomBytes,randomUUID} from 'node:crypto';
import {FoodRepository,normalizeQuery,type Queryable} from './food-repository';
import {sessionDigest,SESSION_SECONDS} from './admin-auth';
import type {AdminFoodRequest} from '../admin-types';

type Row={id:string;query:string;request_count:number;status:AdminFoodRequest['status'];version:number;created_at:Date;updated_at:Date;food:AdminFoodRequest['food'];approved_food_id:string|null;recipe:AdminFoodRequest['recipe'];recipe_published:boolean;lease_until:Date|null;lease_kind:string|null};
const dto=(r:Row):AdminFoodRequest=>({id:r.id,query:r.query,count:r.request_count,status:r.status,version:r.version,createdAt:r.created_at.toISOString(),updatedAt:r.updated_at.toISOString(),food:r.food,approvedFoodId:r.approved_food_id,recipe:r.recipe,recipePublished:r.recipe_published,generating:r.lease_kind==='recipe'&&!!r.lease_until&&r.lease_until.getTime()>Date.now()});

export class AdminRepository {
 constructor(readonly foods:FoodRepository){}
 get db(){return this.foods.db;}
 async initialize(){
  await this.db.query(`CREATE TABLE IF NOT EXISTS fodmap_requests (
   id TEXT PRIMARY KEY,query TEXT UNIQUE NOT NULL,request_count INTEGER NOT NULL DEFAULT 1,
   status TEXT NOT NULL DEFAULT 'pending',version INTEGER NOT NULL DEFAULT 1,
   created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
   food JSONB,approved_food_id TEXT REFERENCES fodmap_foods(id),recipe JSONB,recipe_published BOOLEAN NOT NULL DEFAULT FALSE,
   lease_token TEXT,lease_kind TEXT,lease_until TIMESTAMPTZ)`);
  await this.db.query('CREATE TABLE IF NOT EXISTS fodmap_admin_sessions (token_hash TEXT PRIMARY KEY,password_version TEXT NOT NULL,expires_at TIMESTAMPTZ NOT NULL)');
  await this.db.query('CREATE TABLE IF NOT EXISTS fodmap_admin_limits (key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at TIMESTAMPTZ NOT NULL)');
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
}
