import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { menus } from '../lib/catalog.ts';

const foods=JSON.parse(readFileSync('data/foods-seed.json','utf8'));
const additions=JSON.parse(readFileSync('data/menus-expanded.json','utf8'));
const byId=new Map(foods.map(food=>[food.id,food]));
const targets=foods.filter(food=>food.fodmap==='저포드맵'&&!['유지·양념','허브'].includes(food.category));

test('every low-FODMAP food outside seasoning and herbs has at least one stored recipe',()=>{
  assert.equal(targets.length,81);
  const all=[...menus,...additions];
  for(const food of targets)assert.ok(all.some(menu=>menu.ingredients.some(item=>item.id===food.id)),food.name);
});

test('new recipes use only existing low-FODMAP foods, keep all tags in the actual recipe, and declare portions',()=>{
  const ids=new Set(menus.map(menu=>menu.id));
  for(const menu of additions) {
    assert.ok(!ids.has(menu.id),menu.id);ids.add(menu.id);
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
