import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const seed = {id:'legacy-1',name:'사과',category:'과일',fodmap:'고포드맵',serving:'',note:'기존 분류',aliases:['apple'],sourceUrls:[],checkedAt:'2026-12-13',evidence:'limited',origin:'seed'};
const load = () => import('../lib/server/food-repository.ts');
test('restoring original research migrates Edamam seed grades and provenance without touching other or web records',async()=>{
 const {openDatabase,FoodRepository}=await load();
 const dir=await mkdtemp(join(tmpdir(),'food-edamam-'));
 let db;
 try {
  db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
  const repo=new FoodRepository(db);await repo.initialize([]);
  const catalog=JSON.parse(readFileSync('data/foods-seed.json','utf8'));
  const corrections=catalog.filter(food=>['goji_berry_dried','xylitol','coconut_flour'].includes(food.id));
  assert.equal(corrections.length,3);
  for(const food of corrections)await repo.complete(food.name,{...food,fodmap:'저포드맵',note:'Edamam FODMAP_FREE',checkedAt:'2026-12-14',sourceUrls:['https://developer.edamam.com/food-database-api-docs'],evidence:'secondary'});
  await repo.complete(seed.name,seed);
  await repo.initialize([...corrections,{...seed,fodmap:'저포드맵'}]);
  await repo.initialize([...corrections,{...seed,fodmap:'저포드맵'}]);
  for(const food of corrections) {
   assert.equal(food.fodmap,'고포드맵');
   assert.deepEqual(await repo.find(food.name),food);
  }
  assert.deepEqual(await repo.find(seed.name),seed);
  const web={...corrections[1],origin:'web',fodmap:'주의',note:'사용자 추가 근거'};
  await db.query('UPDATE fodmap_foods SET record=$2::jsonb WHERE id=$1',[web.id,JSON.stringify(web)]);
  await repo.initialize(corrections);
  assert.deepEqual(await repo.find(web.name),web);
  assert.equal((await repo.list('',50,0)).total,4);
 } finally {if(db)await db.close();await rm(dir,{recursive:true,force:true});}
});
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
test('initialization retires uncommon seed foods and their aliases while preserving user-added foods', async () => {
 const {openDatabase,FoodRepository}=await load();
 const dir=await mkdtemp(join(tmpdir(),'food-retired-seed-'));
 let db;
 try {
  db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
  let repo=new FoodRepository(db);await repo.initialize([seed]);
  const retired=[
    {...seed,id:'bulgur_wheat',name:'불구르(밀)',aliases:['bulgur wheat']},
    {...seed,id:'persimmon_sharon',name:'감(샤론 품종)',aliases:['persimmon sharon']},
    {...seed,id:'water',name:'물',aliases:['water']},
  ];
  const saved={...seed,id:'parsnip',name:'저장한 식재료',aliases:[],origin:'web'};
  for(const food of retired)await repo.complete(food.name,food);
  await repo.complete(saved.name,saved);
  await db.close();db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
  repo=new FoodRepository(db);await repo.initialize([seed]);
  await repo.initialize([seed]);
  for(const food of retired)for(const query of [food.name,...food.aliases])assert.equal(await repo.find(query),null);
  assert.equal((await repo.find('apple')).id,seed.id);
  assert.equal((await repo.find(saved.name)).id,saved.id);
  assert.equal((await repo.list('',50,0)).total,2);
 } finally {if(db)await db.close();await rm(dir,{recursive:true,force:true});}
});
test('seed name corrections preserve existing classifications and old-name lookup', async () => {
 const {openDatabase,FoodRepository}=await load();
 const dir=await mkdtemp(join(tmpdir(),'food-seed-names-'));
 let db;
 try {
  db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
  const repo=new FoodRepository(db);
  const old={...seed,id:'edamame',name:'에다마메(풋대두)',aliases:['edamame']};
  const renamed={...old,name:'풋콩(풋대두)',fodmap:'저포드맵',aliases:[old.name,'edamame']};
  await repo.initialize([old]);await repo.initialize([renamed]);await repo.initialize([renamed]);
  for(const query of [old.name,renamed.name,'edamame']) {
    const found=await repo.find(query);
    assert.equal(found?.id,old.id);assert.equal(found.name,renamed.name);
    assert.equal(found.fodmap,old.fodmap);assert.equal(found.note,old.note);
  }
  assert.equal((await repo.list('',50,0)).total,1);
 } finally {if(db)await db.close();await rm(dir,{recursive:true,force:true});}
});
test('explicit scope notes migrate with names without changing stored classifications or evidence', async () => {
 const {openDatabase,FoodRepository}=await load();
 const dir=await mkdtemp(join(tmpdir(),'food-scope-notes-'));
 let db;
 try {
  db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
  const repo=new FoodRepository(db);
  const old={...seed,id:'korean_large_green_onion',name:'대파(국내 품종·부위 미지정)',aliases:[]};
  const renamed={...old,name:'대파(흰부분)',note:'국내 대파 흰부분 기준. 직접 검사 근거와 검증된 1회량은 미확인으로 주의. 해외 스프링어니언 초록잎 자료를 적용하지 않음.',fodmap:'저포드맵',evidence:'primary',aliases:[old.name]};
  await repo.initialize([old]);await repo.initialize([renamed]);
  const found=await repo.find(renamed.name);
  assert.equal(found.note,renamed.note);
  assert.equal(found.fodmap,old.fodmap);assert.equal(found.evidence,old.evidence);
  assert.equal((await repo.find(old.name)).id,old.id);
 } finally {if(db)await db.close();await rm(dir,{recursive:true,force:true});}
});
