import type { FoodRecord, FoodListResult, FoodResearchResult } from './food-types';

const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 10000;
const nonempty = (value: unknown): value is string => text(value) && value.trim().length > 0;
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 100 && value.every(nonempty);
const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const invalid = (): never => { throw new Error('식품 응답 형식을 확인할 수 없어요.'); };

export function safeSourceUrl(value: unknown): value is string {
  if (!nonempty(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !!url.hostname;
  } catch { return false; }
}

export function parseFood(value: unknown): FoodRecord {
  if (!object(value) || !nonempty(value.id) || !nonempty(value.name) || !nonempty(value.category) ||
      typeof value.fodmap !== 'string' || !['저포드맵', '주의', '고포드맵'].includes(value.fodmap) ||
      !text(value.serving) || !text(value.note) || !strings(value.aliases) || !strings(value.sourceUrls) ||
      !value.sourceUrls.every(safeSourceUrl) || !nonempty(value.checkedAt) || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value.checkedAt) ||
      !Number.isFinite(Date.parse(value.checkedAt)) || new Date(`${value.checkedAt.slice(0, 10)}T00:00:00.000Z`).toISOString().slice(0, 10) !== value.checkedAt.slice(0, 10) || typeof value.evidence !== 'string' || !['primary', 'secondary', 'limited'].includes(value.evidence) ||
      typeof value.origin !== 'string' || !['seed', 'web'].includes(value.origin)) return invalid();
  return { id: value.id, name: value.name, category: value.category, fodmap: value.fodmap as FoodRecord['fodmap'], serving: value.serving, note: value.note, aliases: [...value.aliases], sourceUrls: [...value.sourceUrls], checkedAt: value.checkedAt, evidence: value.evidence as FoodRecord['evidence'], origin: value.origin as FoodRecord['origin'] };
}

export function parseFoodResearch(value: unknown): FoodResearchResult {
  if (!object(value) || (value.source !== 'database' && value.source !== 'web') || typeof value.created !== 'boolean') return invalid();
  return { food: parseFood(value.food), source: value.source, created: value.created };
}

export function apiErrorMessage(value: unknown): string {
  return object(value) && nonempty(value.error) && nonempty(value.message) && value.message.length <= 500
    ? value.message : '식품 요청을 완료하지 못했어요. 다시 시도해 주세요.';
}

export function parseFoodList(value: unknown): FoodListResult {
  if (!object(value) || !Array.isArray(value.items) || !integer(value.total) || !integer(value.offset) ||
      !integer(value.limit) || value.limit < 1 || value.limit > 1000 || value.items.length > value.limit ||
      (value.total < value.offset + value.items.length && value.items.length > 0) || typeof value.researchAvailable !== 'boolean') return invalid();
  const items = value.items.map(parseFood);
  if (new Set(items.map((food) => food.id)).size !== items.length) return invalid();
  return { items, total: value.total, offset: value.offset, limit: value.limit, researchAvailable: value.researchAvailable };
}

export const normalizeFoodQuery = (query: string) => query.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ko');
export const hasExactFood = (foods: FoodRecord[], query: string) => foods.some((food) => [food.name, ...food.aliases].some((name) => normalizeFoodQuery(name) === normalizeFoodQuery(query)));
const merge = (previous: FoodRecord[], next: FoodRecord[]) => [...new Map([...previous, ...next].map((food) => [food.id, food])).values()];

export type CatalogSnapshot = {
  query: string; items: FoodRecord[]; records: FoodRecord[]; total: number; nextOffset: number;
  researchAvailable: boolean; loading: boolean; researching: boolean;
  status: 'loading' | 'ready' | 'error'; error: string; notice: string;
};

/** GET-only discovery; the sole POST lives behind explicit research(). */
export class FoodCatalogClient {
  snapshot: CatalogSnapshot = { query: '', items: [], records: [], total: 0, nextOffset: 0, researchAvailable: false, loading: true, researching: false, status: 'loading', error: '', notice: '' };
  private listeners = new Set<() => void>();
  private generation = 0;
  private revision = 0;
  private request?: AbortController;
  constructor(private transport: typeof fetch = (...args) => fetch(...args)) {}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snapshot;
  private update(patch: Partial<CatalogSnapshot>) { this.snapshot = { ...this.snapshot, ...patch }; this.listeners.forEach((listener) => listener()); }
  setQuery(query: string) {
    if (query === this.snapshot.query) return;
    this.revision++; this.generation++; this.request?.abort();
    this.update({ query, items: [], total: 0, nextOffset: 0, loading: true, status: 'loading', error: '', notice: '' });
  }
  async search(query = this.snapshot.query, append = false) {
    this.setQuery(query);
    const generation = ++this.generation;
    this.request?.abort(); this.request = new AbortController();
    const offset = append ? this.snapshot.nextOffset : 0;
    this.update({ loading: true, error: '', notice: '' });
    try {
      const params = new URLSearchParams({ q: query.trim(), limit: '1000', offset: String(offset) });
      const response = await this.transport(`/api/foods?${params}`, { signal: this.request.signal, cache: 'no-store' });
      const body: unknown = await response.json();
      if (generation !== this.generation) return;
      if (!response.ok) throw new Error(apiErrorMessage(body));
      const data = parseFoodList(body);
      if (data.offset !== offset || (data.items.length === 0 && data.total > offset)) return invalid();
      this.update({ items: append ? merge(this.snapshot.items, data.items) : data.items, records: merge(this.snapshot.records, data.items), total: data.total, nextOffset: data.offset + data.items.length, researchAvailable: data.researchAvailable, loading: false, status: 'ready' });
    } catch (error) {
      if (generation !== this.generation) return;
      this.update({ loading: false, status: 'error', error: error instanceof Error ? error.message : '식품 목록을 불러오지 못했어요.' });
    }
  }
  async loadMore() { if (!this.snapshot.loading && this.snapshot.nextOffset < this.snapshot.total) await this.search(this.snapshot.query, true); }
  async research() {
    const current = this.snapshot;
    const query = current.query.trim();
    if (!query || query.length > 100 || current.loading || current.researching || current.status !== 'ready' || !current.researchAvailable || hasExactFood(current.records, query)) return;
    const revision = this.revision;
    this.update({ researching: true, error: '', notice: '' });
    try {
      const response = await this.transport('/api/foods/research', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error(apiErrorMessage(body));
      const data = parseFoodResearch(body);
      const records = merge(this.snapshot.records, [data.food]);
      if (revision === this.revision) {
        this.generation++; this.request?.abort();
        const existing = this.snapshot.items.some((food) => food.id === data.food.id);
        const items = merge(this.snapshot.items, [data.food]);
        const total = Math.max(items.length, this.snapshot.total + (!existing && data.created ? 1 : 0));
        const nextOffset = this.snapshot.nextOffset >= this.snapshot.total ? total : this.snapshot.nextOffset;
        this.update({ records, items, total, nextOffset, loading: false, status: 'ready', notice: data.source === 'database' ? '저장된 식품을 찾았어요.' : '웹 조사 결과를 DB에 저장했어요. 출처를 확인해 주세요.' });
      } else {
        this.update({ records });
        await this.search();
      }
    } catch (error) {
      if (revision === this.revision) this.update({ error: error instanceof Error ? error.message : '웹 조사를 완료하지 못했어요.' });
    } finally { this.update({ researching: false }); }
  }
  restore(value: unknown) {
    if (!Array.isArray(value) || value.length > 5000) return;
    const records: FoodRecord[] = [];
    for (const item of value) { try { records.push(parseFood(item)); } catch { /* Ignore corrupt cached metadata, never selection IDs. */ } }
    this.update({ records: merge(this.snapshot.records, records) });
  }
  dispose() { this.generation++; this.request?.abort(); }
}
