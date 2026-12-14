import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const seed = {id:'legacy-1',name:'사과',category:'과일',fodmap:'고포드맵',serving:'',note:'기존 분류',aliases:['apple'],sourceUrls:[],checkedAt:'2026-12-13',evidence:'limited',origin:'seed'};
const load = () => import('../lib/server/food-repository.ts');
test('database is configuration-required without explicit persistence and forbids Vercel local storage',async()=>{
 const {openDatabase}=await load();
 await assert.rejects(()=>openDatabase({}),/database_configuration_required/);
 await assert.rejects(()=>openDatabase({VERCEL:'1',FOOD_LOCAL_DB_PATH:'/must-not-create'}),/database_configuration_required/);
});
test('real PGlite persists seeds, aliases and exact variants without overwriting', async () => {
  const {openDatabase, FoodRepository, normalizeQuery} = await load();
  const dir=await mkdtemp(join(tmpdir(),'food-db-'));
  let db;
  try {
    db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
    let repo=new FoodRepository(db); await repo.initialize([seed]);
    await repo.initialize([{...seed,fodmap:'저포드맵'}]);
    assert.equal((await repo.find(' APPLE ')).fodmap,'고포드맵');
    assert.equal(await repo.find('사과 주스'),null);
    assert.equal(normalizeQuery('  A  B '),'a b');
    assert.equal(normalizeQuery('  A\t B\n '),'a b');
    assert.throws(()=>normalizeQuery('😀'.repeat(81)));
    assert.equal(normalizeQuery('😀'.repeat(80)),'😀'.repeat(80));
    assert.equal((await repo.list('사과',50,0)).total,1);
    await db.close(); db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
    repo=new FoodRepository(db); await repo.initialize([]);
    assert.equal((await repo.find('apple')).id,'legacy-1');
    assert.deepEqual((await repo.list('%',50,0)).items,[]);
  } finally {if(db)await db.close();await rm(dir,{recursive:true,force:true});}
});
