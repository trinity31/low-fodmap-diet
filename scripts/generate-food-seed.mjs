import { readFileSync, writeFileSync } from 'node:fs';
import { foodItems } from '../lib/catalog.ts';
import { buildFoodSeed, foodSeedHash } from './food-seed.mjs';

const research = JSON.parse(readFileSync('data/foods-research.json', 'utf8'));
const checkedAt = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(checkedAt ?? '')) throw new Error('Pass the catalog research date YYYY-MM-DD');
const seed = buildFoodSeed(research, foodItems, checkedAt);
writeFileSync('data/foods-seed.json', JSON.stringify(seed, null, 2) + '\n');
const verified = JSON.parse(readFileSync('data/foods-seed.json', 'utf8'));
if (foodSeedHash(verified) !== foodSeedHash(seed)) throw new Error('Seed output verification failed');
console.log(JSON.stringify({researchItems: research.length, totalFoods: seed.length,
  preservedLegacyIds: foodItems.map(food => food.id), sha256: foodSeedHash(seed),
  note: 'Three additional legacy ingredient variants preserve old recipes and localStorage references.'}, null, 2));
