import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { foodItems } from '../lib/catalog.ts';
import { buildFoodSeed } from '../scripts/food-seed.mjs';

const research = JSON.parse(readFileSync('data/foods-research.json', 'utf8'));

test('research catalog becomes a unique sourced seed while preserving all legacy food IDs', () => {
  const seed = buildFoodSeed(research, foodItems, '2026-12-13');
  assert.equal(research.length, 238);
  assert.equal(seed.length, 241);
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
