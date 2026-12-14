// Server boundary: import only from route handlers or other lib/server modules.
import type { FoodRecord } from '../food-types';
import catalogPolicy from '../../data/food-catalog-policy.json';

export type Queryable = { query<T = Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{rows: T[]}> };
export type Database = Queryable & { transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>; close(): Promise<void> };
export type Environment = Record<string, string | undefined>;

export function normalizeQuery(input: string): string {
  if (typeof input !== 'string') throw new Error('invalid_query');
  const value = input.normalize('NFC').toLowerCase().trim().replace(/\s+/gu, ' ');
  if (/[\u0000-\u001f\u007f]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value)) throw new Error('invalid_query');
  if (!value || Array.from(value).length > 80) throw new Error('invalid_query');
  return value;
}

export async function openDatabase(env: Environment): Promise<Database> {
  if (env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: env.DATABASE_URL, max: 5, connectionTimeoutMillis: 8000, idleTimeoutMillis: 30000 });
    pool.on('error', () => { /* Never log connection strings or provider errors. */ });
    return {
      query: async <T>(sql: string, values?: unknown[]) => { const r = await pool.query(sql, values); return {rows: r.rows as T[]}; },
      transaction: async <T>(fn: (tx: Queryable) => Promise<T>) => {
        const client = await pool.connect();
        try { await client.query('BEGIN'); const result = await fn({query: async <R>(sql: string, values?: unknown[]) => {const r = await client.query(sql,values);return {rows:r.rows as R[]};}}); await client.query('COMMIT'); return result; }
        catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
      },
      close: () => pool.end(),
    };
  }
  if (!env.FOOD_LOCAL_DB_PATH || env.VERCEL) throw new Error('database_configuration_required');
  const { PGlite } = await import('@electric-sql/pglite');
  const engine = new PGlite(env.FOOD_LOCAL_DB_PATH);
  await engine.waitReady;
  return {
    query: async <T>(sql: string, values?: unknown[]) => { const r = await engine.query(sql, values); return {rows: r.rows as T[]}; },
    transaction: fn => engine.transaction(tx => fn({query: async <T>(sql: string, values?: unknown[]) => {const r = await tx.query(sql, values);return {rows:r.rows as T[]};}})),
    close: () => engine.close(),
  };
}

export class FoodRepository {
  constructor(public readonly db: Database) {}
  async initialize(seeds: FoodRecord[]) {
    await this.db.transaction(async tx => {
      await tx.query('CREATE TABLE IF NOT EXISTS fodmap_foods (id TEXT PRIMARY KEY, record JSONB NOT NULL)');
      await tx.query('CREATE TABLE IF NOT EXISTS fodmap_keys (key TEXT PRIMARY KEY, food_id TEXT NOT NULL REFERENCES fodmap_foods(id))');
      await tx.query('CREATE TABLE IF NOT EXISTS fodmap_mutex (id INTEGER PRIMARY KEY)');
      await tx.query('INSERT INTO fodmap_mutex(id) VALUES (1) ON CONFLICT DO NOTHING');
      await tx.query('CREATE TABLE IF NOT EXISTS fodmap_jobs (key TEXT PRIMARY KEY, status TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)');
      await tx.query('CREATE TABLE IF NOT EXISTS fodmap_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL)');
      await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
      // Apply catalog retirements to existing seed rows without touching user-added foods.
      await tx.query("DELETE FROM fodmap_keys WHERE food_id IN (SELECT id FROM fodmap_foods WHERE id=ANY($1::text[]) AND record->>'origin'='seed')",[catalogPolicy.retiredSeedIds]);
      await tx.query("DELETE FROM fodmap_foods WHERE id=ANY($1::text[]) AND record->>'origin'='seed'",[catalogPolicy.retiredSeedIds]);
      const classificationOverrides: Record<string, object> = catalogPolicy.classificationOverrides;
      for (const food of seeds) {
        const inserted = await tx.query('INSERT INTO fodmap_foods(id,record) VALUES ($1,$2::jsonb) ON CONFLICT DO NOTHING RETURNING id', [food.id, JSON.stringify(food)]);
        let changed=inserted.rows.length>0;
        const rename=Object.hasOwn(catalogPolicy.displayNames,food.id);
        const classification=classificationOverrides[food.id];
        if(!changed && (rename || classification)) {
          // Only explicitly reviewed overrides may replace a stored seed classification.
          const metadata=JSON.stringify({...(rename?{name:food.name,aliases:food.aliases,...(Object.hasOwn(catalogPolicy.notes,food.id)?{note:food.note}:{})}:{}),...classification});
          const updated=await tx.query("UPDATE fodmap_foods SET record=record || $2::jsonb WHERE id=$1 AND record->>'origin'='seed' AND NOT (record @> $2::jsonb) RETURNING id",[food.id,metadata]);
          changed=updated.rows.length>0;
        }
        if (changed) for (const key of new Set([food.name,...food.aliases].map(normalizeQuery))) {
          await tx.query('INSERT INTO fodmap_keys(key,food_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [key,food.id]);
        }
      }
    });
  }
  async find(query: string, tx: Queryable = this.db): Promise<FoodRecord | null> {
    const r = await tx.query<{record: FoodRecord}>('SELECT f.record FROM fodmap_keys k JOIN fodmap_foods f ON f.id=k.food_id WHERE k.key=$1',[normalizeQuery(query)]);
    return r.rows[0]?.record ?? null;
  }
  async claim(query:string,quota:{buckets:{key:string;limit:number}[]}):Promise<FoodRecord|null> {
    return this.db.transaction(async tx=>{
      await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
      const cached=await this.find(query,tx);if(cached)return cached;
      const claimed=await tx.query("INSERT INTO fodmap_jobs(key,status) VALUES($1,'pending') ON CONFLICT(key) DO UPDATE SET status='pending',updated_at=CURRENT_TIMESTAMP WHERE fodmap_jobs.status='failed' AND fodmap_jobs.updated_at<CURRENT_TIMESTAMP-INTERVAL '120 seconds' RETURNING key",[query]);
      if(!claimed.rows.length)throw new Error('research_busy');
      for(const bucket of quota.buckets) {
        const used=await tx.query<{count:number}>('SELECT count FROM fodmap_limits WHERE key=$1',[bucket.key]);
        if((used.rows[0]?.count??0)>=bucket.limit)throw new Error('rate_limited');
        await tx.query('INSERT INTO fodmap_limits(key,count) VALUES($1,1) ON CONFLICT(key) DO UPDATE SET count=fodmap_limits.count+1',[bucket.key]);
      }
      return null;
    });
  }
  async fail(query:string) {
    await this.db.query("UPDATE fodmap_jobs SET status='failed',updated_at=CURRENT_TIMESTAMP WHERE key=$1 AND status='pending'",[query]);
  }
  async complete(query:string,food:FoodRecord) {
    await this.db.transaction(async tx=>{
      await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
      await this.insertReviewed(query,food,tx);
      await tx.query("UPDATE fodmap_jobs SET status='completed',updated_at=CURRENT_TIMESTAMP WHERE key=$1 AND status='pending'",[query]);
    });
  }
  async insertReviewed(query:string,food:FoodRecord,tx:Queryable){
    const keys=[...new Set([query,food.name,...food.aliases].map(normalizeQuery))];
    for(const key of keys)if(await this.find(key,tx))throw new Error('already_exists');
    await tx.query('INSERT INTO fodmap_foods(id,record) VALUES ($1,$2::jsonb)',[food.id,JSON.stringify(food)]);
    for(const key of keys)await tx.query('INSERT INTO fodmap_keys(key,food_id) VALUES ($1,$2)',[key,food.id]);
  }
  async records(ids:string[],tx:Queryable=this.db):Promise<FoodRecord[]>{
    if(!ids.length)return [];
    const r=await tx.query<{record:FoodRecord}>('SELECT record FROM fodmap_foods WHERE id=ANY($1::text[])',[ids]);return r.rows.map(item=>item.record);
  }
  async list(query: string, limit: number, offset: number, tx:Queryable=this.db) {
    const key = query.trim() ? normalizeQuery(query) : '';
    const needle = `%${key.replace(/[\\%_]/g, '\\$&')}%`;
    const where = "WHERE $1='' OR EXISTS (SELECT 1 FROM fodmap_keys k WHERE k.food_id=f.id AND k.key LIKE $2 ESCAPE '\\')";
    const count = await tx.query<{total: string}>(`SELECT COUNT(*) AS total FROM fodmap_foods f ${where}`, [key,needle]);
    const rows = await tx.query<{record: FoodRecord}>(`SELECT f.record FROM fodmap_foods f ${where} ORDER BY f.record->>'name', f.id LIMIT $3 OFFSET $4`,[key,needle,limit,offset]);
    return {items:rows.rows.map(r=>r.record),total:Number(count.rows[0].total),limit,offset};
  }
}
