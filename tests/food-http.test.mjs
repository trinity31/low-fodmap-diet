import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {FoodRepository,openDatabase} from '../lib/server/food-repository.ts';
import {createFoodHandlers} from '../lib/server/food-http.ts';
import {seed,post} from './helpers/food-fixtures.mjs';
test('public food searches stay read-only and the retired research endpoint always rejects',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'public-foods-')),db=await openDatabase({FOOD_LOCAL_DB_PATH:dir});
 try {
  const repository=new FoodRepository(db);await repository.initialize([seed]);const handlers=createFoodHandlers({repository});
  for(const query of ['apple','새 식품'])assert.equal((await handlers.POST(post(query))).status,403);
  const r=await handlers.GET(new Request('http://localhost:3000/api/foods?q=apple'));const body=await r.json();
  assert.equal(body.total,1);assert.equal(body.items[0].id,seed.id);assert.equal(body.researchAvailable,false);
  for(const suffix of ['limit=0','limit=1001','limit=-1','offset=1.5','q='+encodeURIComponent('x'.repeat(81))])assert.equal((await handlers.GET(new Request('http://localhost:3000/api/foods?'+suffix))).status,400);
  assert.equal((await repository.list('',50,0)).total,1);
 }finally{await db.close();await rm(dir,{recursive:true,force:true});}
});
