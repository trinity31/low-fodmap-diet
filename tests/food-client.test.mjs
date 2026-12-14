import test from 'node:test';
import assert from 'node:assert/strict';
import * as client from '../lib/food-client.ts';
import seed from '../data/foods-seed.json' with { type: 'json' };

test('all 202 real seed records with empty serving pass list and research DTO parsing', () => {
  assert.equal(seed.length, 202);
  assert.ok(seed.every((record) => record.serving === ''));
  const payload = { items: seed, total: seed.length, offset: 0, limit: 1000, researchAvailable: false };
  assert.deepEqual(client.parseFoodList(payload), payload);
});

test('all 202 real seed records with empty serving pass research DTO parsing', () => {
  assert.equal(seed.length, 202);
  assert.ok(seed.every((record) => record.serving === ''));
  for (const record of seed) {
    const research = { food: record, source: 'database', created: false };
    assert.deepEqual(client.parseFoodResearch(research), research);
  }
});

test('both DTO parsers still reject nonstring, missing and oversized serving', () => {
  const { serving: omitted, ...missingServing } = seed[0];
  const invalid = [missingServing, ...[{}, null, undefined, [], 0, false, 'x'.repeat(10001)].map((serving) => ({ ...seed[0], serving }))];
  for (const record of invalid) {
    assert.throws(() => client.parseFoodList({ items: [record], total: 1, offset: 0, limit: 1000, researchAvailable: false }), /응답/);
    assert.throws(() => client.parseFoodResearch({ food: record, source: 'database', created: false }), /응답/);
  }
});

test('serving remains a bounded string without changing other required fields', () => {
  const record = { ...seed[0], serving: 'x'.repeat(10000) };
  assert.equal(client.parseFoodList({ items: [record], total: 1, offset: 0, limit: 1000, researchAvailable: false }).items[0].serving, record.serving);
  assert.equal(client.parseFoodResearch({ food: record, source: 'database', created: false }).food.serving, record.serving);
  for (const field of ['id', 'name', 'category', 'checkedAt', 'evidence', 'origin']) {
    assert.throws(() => client.parseFoodList({ items: [{ ...record, [field]: '' }], total: 1, offset: 0, limit: 1000, researchAvailable: false }), /응답/);
    assert.throws(() => client.parseFoodResearch({ food: { ...record, [field]: '' }, source: 'database', created: false }), /응답/);
  }
});

export const food = { id: 'new-food', name: '새 식품', category: '채소', fodmap: '주의', serving: '30g', note: '섭취량 확인', aliases: ['별칭'], sourceUrls: ['https://www.monashfodmap.com/blog/'], checkedAt: '2026-12-13', evidence: 'limited', origin: 'web' };
test('research parser rejects invalid nested payloads and errors never render objects', () => {
  assert.deepEqual(client.parseFoodResearch({ food, source: 'web', created: true }), { food, source: 'web', created: true });
  for (const bad of [null, { food, source: {}, created: true }, { food: { ...food, note: {} }, source: 'web', created: true }, { food, source: 'web', created: 1 }]) assert.throws(() => client.parseFoodResearch(bad), /응답/);
  assert.equal(client.apiErrorMessage({ error: 'x', message: { secret: 'x' } }), '식품 요청을 완료하지 못했어요. 다시 시도해 주세요.');
  assert.equal(client.apiErrorMessage({ error: 'x', message: '잠시 후 다시 시도해 주세요.' }), '잠시 후 다시 시도해 주세요.');
});
test('food dates must be real calendar dates, not Date.parse rollover', () => {
  for (const checkedAt of ['2026-02-30', '2026-13-01', '2026-02-30T00:00:00.000Z']) assert.throws(() => client.parseFood({ ...food, checkedAt }), /응답/);
});
const list = { items: [food], total: 1001, offset: 0, limit: 1000, researchAvailable: false };
test('strict list parser accepts public DTO and preserves pagination, rejects unsafe fields', () => {
  assert.deepEqual(client.parseFoodList(list), list);
  for (const bad of [null, [], { ...list, total: true }, { ...list, total: 0 }, { ...list, limit: 1001 }, { ...list, researchAvailable: {} }, { ...list, items: [{ ...food, name: {} }] }, { ...list, items: [{ ...food, fodmap: '안전' }] }, { ...list, items: [{ ...food, aliases: [{}] }] }, { ...list, items: [{ ...food, sourceUrls: ['javascript:alert(1)'] }] }, { ...list, items: [{ ...food, sourceUrls: ['https://user:pass@example.com/'] }] }, { ...list, items: [{ ...food, checkedAt: 'not-a-date' }] }]) {
    assert.throws(() => client.parseFoodList(bad), /응답/);
  }
});
