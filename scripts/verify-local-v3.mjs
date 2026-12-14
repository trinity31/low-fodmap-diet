// Finite local acceptance: private PostgreSQL + production Next app + actual browser.
// No real API credentials, inference, public deployment or production database access.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';

const root = process.cwd();
const evidence = path.join(root, 'evidence', 'food-search');
fs.mkdirSync(evidence, { recursive: true });
const pgBin = process.env.FOOD_TEST_PG_BIN;
const browserExecutable = process.env.FOOD_TEST_BROWSER;
if (!pgBin || !browserExecutable) throw new Error('Set FOOD_TEST_PG_BIN and FOOD_TEST_BROWSER to installed public test tools');
const scratch = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'food-pg-'));
fs.chmodSync(scratch, 0o700);
const socketDir = path.join(scratch, 's');
fs.mkdirSync(socketDir, { mode: 0o700 });
const pgData = path.join(scratch, 'db');
const tests = [];
let pgStarted = false, app, browser;
const baseEnv = Object.fromEntries(['PATH', 'HOME', 'LANG', 'TMPDIR', 'LD_LIBRARY_PATH', 'FONTCONFIG_FILE'].filter(k => process.env[k]).map(k => [k, process.env[k]]));
function pg(args) {
  const result = spawnSync(path.join(pgBin, args[0]), args.slice(1), { env: baseEnv, encoding: 'utf8', timeout: 30000 });
  if (result.status !== 0) throw new Error('Local PostgreSQL command failed: ' + args[0] + '\n' + result.stderr);
  return result.stdout;
}
async function check(name, fn) { await fn(); tests.push({ name, passed: true }); console.log('PASS', name); }
function freePort() { return new Promise((resolve, reject) => { const s = net.createServer(); s.on('error', reject); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); }); }
const port = await freePort();
const origin = `http://127.0.0.1:${port}`;
const log = fs.openSync(path.join(evidence, 'production-server.log'), 'w');
async function stopApp() {
  if (!app || app.exitCode !== null) return;
  try { process.kill(-app.pid, 'SIGTERM'); } catch {}
  await Promise.race([once(app, 'exit'), new Promise(resolve => setTimeout(resolve, 8000))]);
  if (app.exitCode === null) { try { process.kill(-app.pid, 'SIGKILL'); } catch {} }
}
const headers = { 'Content-Type': 'application/json', Origin: origin };
try {
  pg(['initdb', '-D', pgData, '-A', 'trust', '--encoding=UTF8', '--locale=C']);
  pg(['pg_ctl', '-D', pgData, '-l', path.join(scratch, 'postgres.log'), '-o', `-k ${socketDir} -c listen_addresses=''`, '-w', 'start']);
  pgStarted = true;
  const dbUrl = `postgresql://${os.userInfo().username}@localhost/postgres?host=${encodeURIComponent(socketDir)}`;
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: root, detached: true, env: { ...baseEnv, NODE_ENV: 'production', DATABASE_URL: dbUrl,
      APP_ORIGIN: origin, NEXT_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', log, log],
  });
  let ready = false;
  for (let i = 0; i < 90; i++) {
    if (app.exitCode !== null) throw new Error('Production app exited early');
    try { const r = await fetch(origin); if (r.ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, 'production app readiness');
  let catalog;
  await check('real PostgreSQL route seeds all 202 foods and keeps 3 labels', async () => {
    const r = await fetch(origin + '/api/foods?limit=1000'); assert.equal(r.status, 200);
    catalog = await r.json(); assert.equal(catalog.total, 202); assert.equal(catalog.items.length, 202);
    assert.equal(new Set(catalog.items.map(x => x.id)).size, 202);
    assert.equal(catalog.researchAvailable, false);
    for (const food of catalog.items) assert.ok(['저포드맵', '주의', '고포드맵'].includes(food.fodmap));
  });
  await check('repeat GET preserves seed cardinality', async () => {
    const r = await fetch(origin + '/api/foods?limit=10&offset=10'); const data = await r.json();
    assert.equal(data.total, 202); assert.equal(data.items.length, 10);
  });
  await check('full DB search finds imported food outside original 18', async () => {
    const r = await fetch(origin + '/api/foods?q=' + encodeURIComponent('블루베리')); const data = await r.json();
    assert.ok(data.items.some(x => x.name === '블루베리'));
  });
  await check('legacy exact lookup needs no provider credentials', async () => {
    const r = await fetch(origin + '/api/foods/research', { method: 'POST', headers, body: JSON.stringify({ query: '감자' }) });
    assert.equal(r.status, 200); const data = await r.json(); assert.equal(data.source, 'database'); assert.equal(data.created, false); assert.equal(data.food.id, 'potato');
  });
  await check('unknown food without app key fails closed without persistence', async () => {
    const query = '독립검증미등록식품';
    const r = await fetch(origin + '/api/foods/research', { method: 'POST', headers, body: JSON.stringify({ query }) });
    assert.equal(r.status, 503); const error = await r.json(); assert.equal(typeof error.message, 'string');
    const after = await (await fetch(origin + '/api/foods?q=' + encodeURIComponent(query))).json(); assert.equal(after.total, 0);
  });
  await check('cross-origin paid POST denied', async () => {
    const r = await fetch(origin + '/api/foods/research', { method: 'POST', headers: { ...headers, Origin: 'https://foreign.example' }, body: JSON.stringify({ query: '다른미등록식품' }) });
    assert.equal(r.status, 403);
  });
  browser = await chromium.launch({ headless: true, executablePath: browserExecutable, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => { if (!localStorage.getItem('lowfodmap-state')) localStorage.setItem('lowfodmap-state', JSON.stringify({ version: 1, fridge: ['potato'], favorites: ['rice'], savedMenus: ['rice-egg-spinach-bowl'] })); });
  const page = await context.newPage();
  const pageErrors = []; page.on('pageerror', error => pageErrors.push(error.message));
  let paidPosts = 0; page.on('request', request => { if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/foods/research') paidPosts++; });
  await check('desktop production home preserves all 30 menu cards', async () => {
    await page.goto(origin); await page.locator('.meal-card').first().waitFor(); assert.equal(await page.locator('.meal-card').count(), 30);
    await page.screenshot({ path: path.join(evidence, 'desktop-home.png'), fullPage: false });
  });
  await check('food UI searches real DB without paid requests on typing', async () => {
    await page.getByRole('button', { name: '식품 분류', exact: true }).click();
    const search = page.getByRole('searchbox', { name: '식품 검색', exact: true }); await search.fill('블루베리');
    await page.getByRole('heading', { name: '블루베리', exact: true }).waitFor(); assert.equal(paidPosts, 0);
    await page.screenshot({ path: path.join(evidence, 'desktop-food-search.png'), fullPage: false });
  });
  await check('new catalog food can enter fridge and survives reload', async () => {
    const row = page.locator('article').filter({ has: page.getByRole('heading', { name: '블루베리', exact: true }) });
    await row.getByRole('button', { name: /냉장고/ }).click();
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem('lowfodmap-state')));
    const berryId = catalog.items.find(x => x.name === '블루베리').id;
    assert.ok(stored.fridge.includes('potato')); assert.ok(stored.fridge.includes(berryId)); assert.deepEqual(stored.savedMenus, ['rice-egg-spinach-bowl']);
    await page.reload(); await page.getByRole('button', { name: '냉장고', exact: true }).click();
    await page.getByRole('button', { name: '블루베리 삭제', exact: true }).waitFor();
    assert.equal(await page.locator('.selected-ingredient').count(), 2);
  });
  await check('fridge and favorites show only saved ingredients and remove them independently', async () => {
    await page.getByRole('button', { name: '블루베리 삭제', exact: true }).click();
    assert.equal(await page.locator('.selected-ingredient').count(), 1);
    let stored = JSON.parse(await page.evaluate(() => localStorage.getItem('lowfodmap-state')));
    assert.deepEqual(stored.fridge, ['potato']); assert.deepEqual(stored.favorites, ['rice']);
    await page.getByRole('button', { name: '즐겨찾기', exact: true }).click();
    assert.equal(await page.locator('.selected-ingredient').count(), 1);
    await page.getByRole('button', { name: '쌀밥 삭제', exact: true }).click();
    assert.equal(await page.locator('.selected-ingredient').count(), 0);
    stored = JSON.parse(await page.evaluate(() => localStorage.getItem('lowfodmap-state')));
    assert.deepEqual(stored.fridge, ['potato']); assert.deepEqual(stored.favorites, []);
    assert.deepEqual(stored.savedMenus, ['rice-egg-spinach-bowl']);
  });
  await check('mobile remains in viewport with 3 classification labels', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: '식품 분류', exact: true }).click();
    await page.getByRole('searchbox', { name: '식품 검색', exact: true }).fill('두부');
    await page.getByRole('heading', { name: '단단한 두부', exact: true }).waitFor();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1); assert.equal(overflow, false);
    assert.equal(paidPosts, 0);
    await page.screenshot({ path: path.join(evidence, 'mobile-food-search.png'), fullPage: false });
  });
  assert.deepEqual(pageErrors, []);
  await context.close();
  await browser.close(); browser = null;
  await stopApp();
  // Verify that schema remains in the real DB after the application process stops.
  const inspection = new Pool({ connectionString: dbUrl, max: 1 });
  try {
    const persisted = await inspection.query('SELECT COUNT(*) AS total FROM fodmap_foods');
    assert.equal(Number(persisted.rows[0].total), 202);
  } finally { await inspection.end(); }
  fs.writeFileSync(path.join(evidence, 'local-acceptance.json'), JSON.stringify({ passed: true, tests, realPostgreSQL: true,
    realProductionBrowser: true, realProviderCalls: 0, paidPosts, pageErrors, totalFoods: 202 }, null, 2));
  console.log('ACCEPTANCE_PASSED', tests.length);
} catch (error) {
  fs.writeFileSync(path.join(evidence, 'local-acceptance-failure.json'), JSON.stringify({ passed: false, completedTests: tests, error: String(error) }, null, 2));
  throw error;
} finally {
  if (browser) await browser.close();
  await stopApp(); fs.closeSync(log);
  if (pgStarted) pg(['pg_ctl', '-D', pgData, '-m', 'fast', '-w', 'stop']);
  fs.rmSync(scratch, { recursive: true, force: true });
}
