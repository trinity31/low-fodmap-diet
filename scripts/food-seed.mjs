import { createHash } from 'node:crypto';
import policy from '../data/food-catalog-policy.json' with {type:'json'};

/** Explicit identity crosswalks only: do not collapse generic fish into salmon. */
const LEGACY = {
  white_rice: 'rice', soba_noodles: 'buckwheat', potato: 'potato',
  korean_zucchini_aehobak: 'zucchini', carrot: 'carrot', spinach: 'spinach',
  cucumber: 'cucumber', tomato_fresh: 'tomato', eggs: 'egg',
  firm_drained_tofu: 'tofu', plain_beef: 'beef', nori_seaweed: 'seaweed',
  sesame_seeds: 'sesame', onion: 'onion', garlic: 'garlic',
};

export function buildFoodSeed(research, legacy, checkedAt) {
  const oldById = new Map(legacy.map(food => [food.id, food]));
  const retired = new Set(policy.retiredSeedIds);
  const seed = research.filter(row => !retired.has(row.id)).map(row => {
    const id = LEGACY[row.id] ?? (oldById.has(row.id) ? `food-${row.id}` : row.id);
    const old = LEGACY[row.id] ? oldById.get(id) : undefined;
    const name = policy.displayNames[id] ?? old?.name ?? row.name_ko;
    return {
      id, name, category: row.category, fodmap: row.fodmap, serving: '',
      note: policy.notes[id] ?? row.note,
      aliases: [...new Set([row.name_ko, row.id.replaceAll('_', ' '), ...(policy.aliases[id] ?? [])])].filter(x => x !== name),
      sourceUrls: [...new Set(row.source_urls)], checkedAt,
      evidence: row.evidence_level, origin: 'seed',
      ...(policy.classificationOverrides[id] ?? {}),
    };
  });
  const sources = ['https://www.monashfodmap.com/about-fodmap-and-ibs/frequently-asked-questions/'];
  for (const old of legacy) {
    if (seed.some(food => food.id === old.id)) continue;
    const greenTop = old.id === 'green-onion-top';
    seed.push({
      id: old.id, name: old.name, category: old.category,
      fodmap: greenTop ? '주의' : old.fodmap, serving: '',
      note: greenTop
        ? '공개 근거는 spring onion 초록 부분이며 국내 대파 초록 부분의 직접 근거는 부족하여 주의로 보관합니다.'
        : 'Monash의 무양념 육류·생선 분류를 적용했습니다. 기존 레시피와 냉장고의 식재료 ID를 보존합니다.',
      aliases: [], sourceUrls: sources, checkedAt,
      evidence: greenTop ? 'limited' : 'primary', origin: 'seed',
    });
  }
  const ids = new Set(), names = new Set();
  for (const food of seed) {
    if (ids.has(food.id) || names.has(food.name)) throw new Error('Duplicate seed identity');
    if (!food.sourceUrls.length || !food.sourceUrls.every(url => url.startsWith('https://'))) throw new Error('Missing seed provenance');
    ids.add(food.id); names.add(food.name);
  }
  return seed;
}

export function foodSeedHash(seed) {
  return createHash('sha256').update(JSON.stringify(seed)).digest('hex');
}
