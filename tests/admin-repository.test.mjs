import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {FoodRepository,openDatabase} from '../lib/server/food-repository.ts';
import {AdminRepository} from '../lib/server/admin-repository.ts';
import {seed} from './helpers/food-fixtures.mjs';

export async function setup() {
 const dir=await mkdtemp(join(tmpdir(),'fodmap-admin-'));const db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
 const foods=new FoodRepository(db);await foods.initialize([seed]);
 const admin=new AdminRepository(foods);await admin.initialize();
 return {db,foods,admin,async close(){await db.close();await rm(dir,{recursive:true,force:true});}};
}
test('requests deduplicate without publishing food and repeat clicks do not inflate counts',async()=>{
 const c=await setup();try {
  const a=await c.admin.request('새 재료','visitor-one');
  const b=await c.admin.request(' 새   재료 ','visitor-one');
  assert.equal(a,b);
  await c.admin.request('새 재료','visitor-two');
  const list=await c.admin.list(0);assert.equal(list.items.length,1);assert.equal(list.items[0].count,2);
  assert.equal(await c.foods.find('새 재료'),null);
 }finally{await c.close();}
});
test('shared limits and hashed sessions survive repository instances; logout and expiry revoke access',async()=>{
 const c=await setup();try {
  await c.admin.limit('login-test',1,60);
  await assert.rejects(()=>new AdminRepository(c.foods).limit('login-test',1,60),/rate_limited/);
  const token=await c.admin.createSession('password-version');
  assert.equal(await c.admin.validSession(token,'password-version'),true);
  assert.equal(await c.admin.validSession(token,'rotated-password'),false);
  const stored=await c.db.query('SELECT token_hash FROM fodmap_admin_sessions');assert.notEqual(stored.rows[0].token_hash,token);
  await c.admin.logout(token);assert.equal(await c.admin.validSession(token,'password-version'),false);
  const expired=await c.admin.createSession('v');await c.db.query("UPDATE fodmap_admin_sessions SET expires_at=CURRENT_TIMESTAMP-INTERVAL '1 second'");
  assert.equal(await c.admin.validSession(expired,'v'),false);
 }finally{await c.close();}
});
