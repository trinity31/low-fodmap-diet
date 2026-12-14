import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { foodItems } from '../lib/catalog.ts';
import { buildFoodSeed } from '../scripts/food-seed.mjs';

const research = JSON.parse(readFileSync('data/foods-research.json', 'utf8'));

test('research catalog becomes a unique sourced seed while preserving all legacy food IDs', () => {
  const seed = buildFoodSeed(research, foodItems, '2026-12-13');
  assert.equal(research.length, 237);
  assert.equal(seed.length, 201);
  assert.equal(new Set(seed.map(x => x.id)).size, seed.length);
  assert.equal(new Set(seed.map(x => x.name)).size, seed.length);
  for (const old of foodItems) {
    const found = seed.find(x => x.id === old.id);
    assert.ok(found, old.id);
    assert.equal(found.name, old.name);
    assert.ok(found.sourceUrls.length);
  }
  assert.equal(seed.find(x => x.id === 'tofu').fodmap, '저포드맵');
  assert.equal(seed.find(x => x.id === 'buckwheat').fodmap, '주의');
  assert.notEqual(seed.find(x => x.id === 'salmon').id, seed.find(x => x.id === 'plain_fish').id);
  assert.notEqual(seed.find(x => x.id === 'chicken').id, seed.find(x => x.id === 'plain_chicken').id);
  assert.ok(seed.every(x => x.serving === '' && ['저포드맵', '주의', '고포드맵'].includes(x.fodmap)));
});
test('Korean grocery catalog removes niche imports and uses familiar names without replacing food identities', () => {
  const seed=buildFoodSeed(research,foodItems,'2026-12-13');
  for(const id of ['persimmon_sharon','parsnip','couscous_wheat','chives','spring_onion_green_tops','radish','salt','black_pepper','water'])
    assert.ok(!seed.some(food=>food.id===id),id);
  for(const id of ['banana_firm','avocado','mozzarella','olive_oil','almonds','zucchini','food-zucchini'])
    assert.ok(seed.some(food=>food.id===id),id);
  assert.equal(seed.find(food=>food.id==='nashi_pear').name,'배(아시아배)');
  assert.equal(seed.find(food=>food.id==='edamame').name,'풋콩(풋대두)');
  assert.ok(seed.find(food=>food.id==='edamame').aliases.includes('에다마메(풋대두)'));
  for(const id of ['nashi_pear','edamame','rolled_oats','oyster_mushroom']) {
    assert.equal(seed.find(food=>food.id===id).fodmap,research.find(food=>food.id===id).fodmap);
  }
});
test('curated display names override legacy labels without replacing ingredient IDs', () => {
  const legacy=foodItems.map(food=>food.id==='egg'?{...food,name:'달걀'}:food);
  const seed=buildFoodSeed(research,legacy,'2026-12-13');
  const egg=seed.find(food=>food.id==='egg');
  assert.equal(egg.name,'달걀(계란)');
  assert.ok(egg.aliases.includes('달걀'));
  assert.ok(egg.aliases.includes('계란'));
  assert.equal(seed.length,201);
});

test('only the three reviewed Edamam decisions replace research classifications with dated provenance', () => {
  const seed=buildFoodSeed(research,foodItems,'2026-12-13');
  const ids=['goji_berry_dried','xylitol','coconut_flour'];
  const changed=seed.filter(food=>research.some(row=>row.id===food.id && row.fodmap!==food.fodmap));
  assert.deepEqual(changed.map(food=>food.id).sort(),[...ids].sort());
  for(const id of ids) {
    const food=seed.find(food=>food.id===id);
    assert.equal(food.fodmap,'저포드맵');
    assert.equal(food.checkedAt,'2026-12-14');
    assert.equal(food.evidence,'secondary');
    assert.equal(food.serving,'');
    assert.ok(food.sourceUrls.includes('https://developer.edamam.com/food-database-api-docs'));
    assert.match(food.note,/FODMAP_FREE/);
    assert.match(food.note,/섭취량/);
    assert.equal(research.find(row=>row.id===id).fodmap,'고포드맵');
  }
});
