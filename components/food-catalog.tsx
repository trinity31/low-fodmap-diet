'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FoodCatalogClient, hasExactFood, normalizeFoodQuery, type CatalogSnapshot } from '../lib/food-client';
import type { FoodItem } from '../lib/types';
import { Icon } from './icon';

const METADATA_KEY = 'lowfodmap-food-metadata';

export function useFoodCatalog(selectedIds: string[], hydrated: boolean) {
  const [client] = useState(() => new FoodCatalogClient());
  const snapshot = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getSnapshot);
  const [cacheReady, setCacheReady] = useState(false);
  const selectedKey = JSON.stringify(selectedIds);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(METADATA_KEY);
      if (raw) client.restore(JSON.parse(raw));
    } catch { /* A broken metadata cache must never clear user selections. */ }
    setCacheReady(true);
    return () => client.dispose();
  }, [client]);
  useEffect(() => {
    const timer = window.setTimeout(() => { void client.search(); }, snapshot.query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [client, snapshot.query]);
  useEffect(() => {
    if (!cacheReady || !hydrated) return;
    const selected = new Set<string>(JSON.parse(selectedKey));
    try {
      window.localStorage.setItem(METADATA_KEY, JSON.stringify(snapshot.records.filter((food) => selected.has(food.id))));
    } catch { /* Optional names cache; the existing selection persistence stays independent. */ }
  }, [snapshot.records, selectedKey, hydrated, cacheReady]);
  return { client, snapshot };
}

type Props = {
  client: Pick<FoodCatalogClient, 'setQuery' | 'research' | 'search' | 'loadMore'>;
  snapshot: CatalogSnapshot;
  fridge: string[];
  favorites: string[];
  onToggleFridge: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  fallback: FoodItem[];
};

export function FoodCatalog({ client, snapshot, fridge, favorites, onToggleFridge, onToggleFavorite, fallback }: Props) {
  const composing = useRef(false);
  const missing = !!snapshot.query.trim() && !hasExactFood(snapshot.records, snapshot.query);
  const disabled = snapshot.loading || snapshot.researching || snapshot.status !== 'ready' || !snapshot.researchAvailable || snapshot.query.trim().length > 100;
  const foods = snapshot.status === 'error'
    ? fallback.filter((food) => normalizeFoodQuery(`${food.name} ${food.category}`).includes(normalizeFoodQuery(snapshot.query)))
    : snapshot.items;
  return (
    <section aria-label="식품 포드맵 분류">
      <div className="section-header">
        <div>
          <h1>식품 포드맵 분류</h1>
          <p className="section-description">식품을 찾아 냉장고와 좋아하는 재료에 담아보세요.</p>
        </div>
        <form className="food-search-form" onSubmit={(event) => {
          event.preventDefault();
          if (!composing.current && missing && !disabled) void client.research();
        }}>
          <div className="search-box">
            <input type="search" aria-label="식품 검색" placeholder="식품을 검색하세요 (예: 양파, 두부)"
              value={snapshot.query} maxLength={100}
              onChange={(event) => client.setQuery(event.target.value)}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={() => { composing.current = false; }}
              onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) event.preventDefault(); }} />
            <span className="search-circle" aria-hidden="true"><Icon name="search" /></span>
          </div>
          {missing && <button className="mode-btn food-research-btn" type="submit" disabled={disabled}>
            {snapshot.researching ? '웹에서 찾는 중…' : '웹에서 찾아 추가'}
          </button>}
        </form>
      </div>
      <div className="catalog-status" aria-live="polite">
        {snapshot.loading ? <p>DB에서 식품을 찾는 중…</p> : snapshot.status === 'ready' && <p>DB 검색 결과 총 {snapshot.total}개 · 현재 {snapshot.items.length}개 표시</p>}
        {missing && !snapshot.loading && snapshot.status === 'ready' && <p>{snapshot.researchAvailable
          ? '등록되지 않은 식품은 버튼이나 Enter로만 웹 조사 후 저장합니다.'
          : '웹 조사는 서버 설정이 필요해요. DB 검색은 계속 사용할 수 있어요.'}</p>}
        {missing && <p>웹 조사는 AI API 비용이 발생할 수 있어요. 입력만으로는 조사하지 않아요.</p>}
        {snapshot.notice && <p>{snapshot.notice}</p>}
      </div>
      {snapshot.error && <p className="warning" role="alert">{snapshot.error} {snapshot.status === 'error' && <>
        기존 오프라인 목록을 표시합니다. <button className="mode-btn" type="button" onClick={() => { void client.search(); }}>다시 시도</button>
      </>}</p>}
      <div className="fodmap-grid" aria-busy={snapshot.loading}>
        {foods.map((food) => (
          <article className="fodmap-row" key={food.id}>
            <div className="food-info">
              <h2 className="fodmap-name">{food.name}</h2>
              <p className="fodmap-portion">{food.category}{food.serving && <> · 1회 {food.serving}</>}</p>
              {'sourceUrls' in food && Array.isArray(food.sourceUrls) && 'origin' in food && 'checkedAt' in food
                ? <details className="food-source"><summary>출처·기준 보기</summary>
                    <p>{food.origin === 'web' ? 'AI 웹조사' : '공개자료 초기목록'} · 확인일 {String(food.checkedAt).slice(0, 10)}</p>
                    {food.note && <p>{food.note}</p>}
                    <ul>{food.sourceUrls.map((url: string, index: number) => <li key={`${url}-${index}`}><a href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} ↗</a></li>)}</ul>
                  </details>
                : <details className="food-source"><summary>기존 오프라인 정보</summary><p>{food.note}</p></details>}
            </div>
            <span className={`fodmap-badge badge-${food.fodmap === '저포드맵' ? 'low' : food.fodmap === '주의' ? 'mid' : 'high'}`}>{food.fodmap}</span>
            <div className="food-actions">
              <button className={`toggle-chip ${fridge.includes(food.id) ? 'is-checked' : ''}`} type="button" aria-label={`${food.name} 냉장고`} aria-pressed={fridge.includes(food.id)} onClick={() => onToggleFridge(food.id)}>냉장고 {fridge.includes(food.id) ? '✓' : '+'}</button>
              <button className={`toggle-chip ${favorites.includes(food.id) ? 'is-fav' : ''}`} type="button" aria-label={`${food.name} 좋아요`} aria-pressed={favorites.includes(food.id)} onClick={() => onToggleFavorite(food.id)}>좋아요 {favorites.includes(food.id) ? '♥' : '♡'}</button>
            </div>
          </article>
        ))}
      </div>
      {!snapshot.loading && !foods.length && <p className="empty-state" role="status">검색한 식품이 없어요. 다른 이름으로 찾거나 웹에서 추가해 보세요.</p>}
      {snapshot.status === 'ready' && snapshot.nextOffset < snapshot.total && <button className="mode-btn catalog-more" type="button" disabled={snapshot.loading} onClick={() => { void client.loadMore(); }}>더 보기</button>}
    </section>
  );
}
