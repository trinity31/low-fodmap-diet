import type { Menu } from './types';

function scoreBySeed(id: string, seed: number) {
  let value = seed || 1;
  for (const char of id) value = (value * 31 + char.charCodeAt(0)) % 9973;
  return value;
}

export function seededOrder(items: Menu[], seed: number) {
  return [...items].sort((a, b) => scoreBySeed(a.id, seed) - scoreBySeed(b.id, seed));
}

export function getRecommendations(menus: Menu[], filterIds: string[], seed: number, limit = 3) {
  const allowed = new Set(filterIds);
  const ordered = seededOrder(menus, seed);

  if (allowed.size === 0) {
    return { items: ordered.slice(0, limit), needsGeneration: false };
  }

  const matched = ordered.filter((menu) => menu.mainIngredientIds.some((id) => allowed.has(id)));
  if (matched.length === 0) {
    return { items: [], needsGeneration: true };
  }

  const filler = ordered.filter((menu) => !matched.some((item) => item.id === menu.id));
  return { items: [...matched, ...filler].slice(0, limit), needsGeneration: false };
}
