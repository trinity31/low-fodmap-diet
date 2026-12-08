import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const catalog = readFileSync('lib/catalog.ts', 'utf8');
const page = readFileSync('app/page.tsx', 'utf8');
const recommendation = readFileSync('lib/recommendation.ts', 'utf8');
const aiRoute = readFileSync('app/api/ai-menu/route.ts', 'utf8');

test('catalog contains the approved initial 10 menu recipes', () => {
  const menuIds = [...catalog.split('export const menus: Menu[] = [')[1].matchAll(/^    id: '([^']+)'/gm)]
    .map((match) => match[1])
    .filter((id) => id.includes('-'));
  assert.equal(menuIds.length, 10);
  assert.match(catalog, /시금치 달걀 덮밥/);
  assert.match(catalog, /오이 달걀 메밀면/);
  assert.match(catalog, /1인분|밥 1공기|100g/);
});

test('selected design navigation labels and primary action are preserved', () => {
  for (const label of ['메뉴', '식품 분류', '냉장고', '즐겨찾기']) assert.match(page, new RegExp(label));
  assert.match(page, /오늘 한 끼 메뉴를 골라보세요/);
  assert.match(page, /메뉴 3개 추천받기/);
  assert.match(page, /bottom-nav/);
});

test('recommendation logic implements match, fallback, and generation-needed branches', () => {
  assert.match(recommendation, /mainIngredientIds\.some/);
  assert.match(recommendation, /matched\.length === 0/);
  assert.match(recommendation, /needsGeneration: true/);
  assert.match(recommendation, /\.slice\(0, limit\)/);
});

test('ai route fails closed without pretending to generate recipes', () => {
  assert.match(aiRoute, /configuration_required/);
  assert.match(aiRoute, /status: 503/);
  assert.doesNotMatch(aiRoute, /fetch\(/);
});
