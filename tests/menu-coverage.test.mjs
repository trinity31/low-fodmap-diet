import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { menus } from '../lib/catalog.ts';
import {filterMenusByIngredients} from '../lib/recommendation.ts';

const foods=JSON.parse(readFileSync('data/foods-seed.json','utf8'));
const additions=JSON.parse(readFileSync('data/menus-expanded.json','utf8'));
const byId=new Map(foods.map(food=>[food.id,food]));
const targets=foods.filter(food=>food.fodmap==='저포드맵'&&!['유지·양념','허브'].includes(food.category));

test('every low-FODMAP food outside seasoning and herbs has at least one stored recipe',()=>{
  assert.equal(targets.length,81);
  for(const food of targets)assert.ok(filterMenusByIngredients(menus,[food.id]).length>0,food.name);
});

test('new recipes use only existing low-FODMAP foods, keep all tags in the actual recipe, and declare portions',()=>{
  assert.equal(new Set(menus.map(menu=>menu.id)).size,menus.length);
  const ids=new Set();
  for(const menu of additions) {
    assert.ok(!ids.has(menu.id),menu.id);ids.add(menu.id);
    assert.deepEqual(menus.find(item=>item.id===menu.id),menu);
    assert.ok(menu.name&&menu.summary&&menu.steps.length>=3,menu.id);
    assert.equal(new Set(menu.ingredients.map(item=>item.id)).size,menu.ingredients.length,menu.id);
    for(const item of menu.ingredients) {
      assert.equal(byId.get(item.id)?.fodmap,'저포드맵',`${menu.id}: ${item.id}`);
      assert.ok(item.amount.trim(),`${menu.id}: ${item.id}`);
    }
    assert.ok(menu.mainIngredientIds.length>0,menu.id);
    for(const id of menu.mainIngredientIds)assert.ok(menu.ingredients.some(item=>item.id===id),`${menu.id}: ${id}`);
  }
  const beer=additions.find(menu=>menu.ingredients.some(item=>item.id==='beer'));
  assert.match(beer.note,/알코올/);
});

test('every new stored recipe has its own matching local WebP asset',()=>{
  assert.equal(new Set(additions.map(menu=>menu.imageSrc)).size,additions.length);
  for(const menu of additions) {
    assert.equal(menu.imageSrc,`/menus/${menu.id}.webp`);
    const bytes=readFileSync(`public${menu.imageSrc}`);
    assert.equal(bytes.subarray(0,4).toString(),'RIFF',menu.id);
    assert.equal(bytes.subarray(8,12).toString(),'WEBP',menu.id);
  }
});

test('new food variants match by their stored IDs without replacing related ingredients',()=>{
 assert.ok(filterMenusByIngredients(menus,['plain_chicken','eggplant']).some(menu=>menu.id==='chicken-eggplant-green-beans'));
 assert.deepEqual(filterMenusByIngredients(menus,['chicken','eggplant']),[]);
});
