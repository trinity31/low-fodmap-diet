import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {menus as registeredMenus} from '../lib/catalog.ts';
import {getRecommendations} from '../lib/recommendation.ts';

const catalog = readFileSync('lib/catalog.ts', 'utf8');
const page = readFileSync('app/page.tsx', 'utf8');
const aiRoute = readFileSync('app/api/ai-menu/route.ts', 'utf8');

test('catalog preserves the original 30 recipes and adds 25 stored recipes', () => {
  const original=JSON.parse(readFileSync('design/menu-image-prompts.json','utf8')).images;
  assert.equal(registeredMenus.length,55);
  for(const {id} of original)assert.ok(registeredMenus.some(menu=>menu.id===id),id);
  assert.match(catalog, /시금치 달걀 덮밥/);
  assert.match(catalog, /오이 달걀 메밀면/);
  assert.match(catalog, /1인분|밥 1공기|100g/);
});

test('navigation labels are preserved without a shuffle button', () => {
  for (const label of ['메뉴', '식품 분류', '냉장고', '즐겨찾기']) assert.match(page, new RegExp(label));
  assert.match(page, /오늘 한 끼 메뉴를 골라보세요/);
  assert.doesNotMatch(page, /메뉴 순서 바꾸기/);
  assert.match(page, /bottom-nav/);
});

test('fridge ingredients match recipe secondary ingredients and prioritize all nine green-onion recipes', () => {
  assert.ok(registeredMenus.every(menu=>!menu.mainIngredientIds.includes('green-onion-top')));
  const result=getRecommendations(registeredMenus,['green-onion-top'],11,registeredMenus.length);
  assert.equal(result.needsGeneration,false);
  assert.equal(result.items.length,55);
  assert.equal(new Set(result.items.map(menu=>menu.id)).size,55);
  const containsGreenOnion=menu=>menu.ingredients.some(ingredient=>ingredient.id==='green-onion-top');
  assert.ok(result.items.slice(0,9).every(containsGreenOnion));
  assert.ok(result.items.slice(9).every(menu=>!containsGreenOnion(menu)));
});

test('an empty ingredient selection shows all registered menus', () => {
  const result=getRecommendations(registeredMenus,[],11,registeredMenus.length);
  assert.equal(result.needsGeneration,false);assert.equal(result.items.length,55);
});

test('unmatched ingredients do not fabricate recipes or report a matching recommendation', () => {
  const result=getRecommendations(registeredMenus,['unregistered-test-ingredient'],11,registeredMenus.length);
  assert.deepEqual(result,{items:[],needsGeneration:true});
});

test('ai route fails closed without pretending to generate recipes', () => {
  assert.match(aiRoute, /configuration_required/);
  assert.match(aiRoute, /status: 503/);
  assert.doesNotMatch(aiRoute, /fetch\(/);
});
