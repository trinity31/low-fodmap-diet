import test from 'node:test';
import assert from 'node:assert/strict';
import {menus} from '../lib/catalog.ts';
import {filterMenusByIngredients} from '../lib/recommendation.ts';

test('all-ingredient filtering includes only recipes containing every selection, including secondary ingredients',()=>{
  const selected=['egg','green-onion-top'];
  const filtered=filterMenusByIngredients(menus,selected);
  assert.ok(filtered.length>0);
  assert.ok(filtered.some(menu=>menu.id==='tomato-egg-rice'));
  assert.ok(!filtered.some(menu=>menu.id==='rice-egg-spinach-bowl'));
  assert.ok(!filtered.some(menu=>menu.id==='chicken-carrot-rice'));
  for(const menu of filtered) {
    const ingredients=new Set(menu.ingredients.map(item=>item.id));
    assert.ok(selected.every(id=>ingredients.has(id)),menu.id);
  }
});

test('one selected ingredient is enough and nonmatching fillers are never added',()=>{
  const filtered=filterMenusByIngredients(menus,['green-onion-top']);
  assert.equal(filtered.length,9);
  assert.ok(filtered.every(menu=>menu.ingredients.some(item=>item.id==='green-onion-top')));
});

test('empty or impossible selections return no menus, and duplicate selections do not require extra quantities',()=>{
  assert.deepEqual(filterMenusByIngredients(menus,[]),[]);
  assert.deepEqual(filterMenusByIngredients(menus,['egg','unregistered-ingredient']),[]);
  assert.deepEqual(filterMenusByIngredients(menus,['egg','egg']),filterMenusByIngredients(menus,['egg']));
});
