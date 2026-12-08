'use client';

import { useEffect, useMemo, useState } from 'react';
import { foodItems, menus } from '../lib/catalog';
import { getRecommendations } from '../lib/recommendation';
import type { FoodItem, Menu } from '../lib/types';

const STORAGE_VERSION = 1;
const EMPTY_STATE = { version: STORAGE_VERSION, fridge: [] as string[], favorites: [] as string[], savedMenus: [] as string[] };
type Tab = '메뉴' | '식품 분류' | '냉장고' | '즐겨찾기';
type FilterMode = 'none' | 'fridge' | 'favorites';
type LocalState = typeof EMPTY_STATE;

function readLocalState(): LocalState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem('lowfodmap-state');
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== STORAGE_VERSION) return EMPTY_STATE;
    return {
      version: STORAGE_VERSION,
      fridge: Array.isArray(parsed.fridge) ? parsed.fridge.filter((id: unknown) => typeof id === 'string') : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id: unknown) => typeof id === 'string') : [],
      savedMenus: Array.isArray(parsed.savedMenus) ? parsed.savedMenus.filter((id: unknown) => typeof id === 'string') : []
    };
  } catch {
    return EMPTY_STATE;
  }
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function namesFor(ids: string[]) {
  return ids.map((id) => foodItems.find((food) => food.id === id)?.name ?? id).join(', ');
}

function RecipeDetail({ menu, state, onClose, onToggleSave }: { menu: Menu; state: LocalState; onClose: () => void; onToggleSave: (id: string) => void }) {
  const saved = state.savedMenus.includes(menu.id);
  const owned = new Set(state.fridge);
  const ownedIngredients = menu.ingredients.filter((item) => owned.has(item.id));
  const neededIngredients = menu.ingredients.filter((item) => !owned.has(item.id));

  return (
    <section className="detail-panel" aria-label="레시피 상세">
      <div className="detail-header">
        <div>
          <p className="eyebrow">1인분 레시피</p>
          <h2>{menu.name}</h2>
          <p>{menu.summary}</p>
        </div>
        <button className="ghost" type="button" onClick={onClose}>닫기</button>
      </div>
      <button className="save-button" type="button" onClick={() => onToggleSave(menu.id)}>{saved ? '저장한 메뉴 해제' : '메뉴 즐겨찾기 저장'}</button>
      <div className="split-grid">
        <div className="recipe-box positive">
          <h3>보유 재료</h3>
          {ownedIngredients.length === 0 ? <p>냉장고 목록과 일치하는 재료가 없습니다.</p> : (
            <ul>{ownedIngredients.map((item) => <li key={item.id}>{foodItems.find((food) => food.id === item.id)?.name} · {item.amount}</li>)}</ul>
          )}
        </div>
        <div className="recipe-box">
          <h3>추가로 준비할 재료</h3>
          <ul>{neededIngredients.map((item) => <li key={item.id}>{foodItems.find((food) => food.id === item.id)?.name} · {item.amount}</li>)}</ul>
        </div>
      </div>
      <div className="recipe-box steps">
        <h3>조리 순서</h3>
        <ol>{menu.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </div>
    </section>
  );
}

function MenuCard({ menu, saved, onOpen, onToggleSave }: { menu: Menu; saved: boolean; onOpen: () => void; onToggleSave: () => void }) {
  return (
    <article className="menu-card">
      <div>
        <p className="eyebrow">주재료 · {namesFor(menu.mainIngredientIds)}</p>
        <h3>{menu.name}</h3>
        <p>{menu.summary}</p>
      </div>
      <div className="card-actions">
        <button type="button" onClick={onOpen}>레시피 보기</button>
        <button className="ghost" type="button" onClick={onToggleSave}>{saved ? '저장됨' : '저장'}</button>
      </div>
    </article>
  );
}

function FoodRow({ food, state, onToggleFridge, onToggleFavorite }: { food: FoodItem; state: LocalState; onToggleFridge: (id: string) => void; onToggleFavorite: (id: string) => void }) {
  return (
    <article className="food-row">
      <div>
        <h3>{food.name}</h3>
        <p>{food.category} · {food.fodmap} · 1회 기준 {food.serving}</p>
        <small>{food.note}</small>
      </div>
      <div className="row-actions">
        <button type="button" className={state.fridge.includes(food.id) ? 'selected' : ''} onClick={() => onToggleFridge(food.id)}>냉장고</button>
        <button type="button" className={state.favorites.includes(food.id) ? 'selected' : ''} onClick={() => onToggleFavorite(food.id)}>좋아요</button>
      </div>
    </article>
  );
}

export default function Page() {
  const [tab, setTab] = useState<Tab>('메뉴');
  const [state, setState] = useState<LocalState>(EMPTY_STATE);
  const [filterMode, setFilterMode] = useState<FilterMode>('none');
  const [seed, setSeed] = useState(11);
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readLocalState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem('lowfodmap-state', JSON.stringify(state));
  }, [hydrated, state]);

  const filterIds = filterMode === 'fridge' ? state.fridge : filterMode === 'favorites' ? state.favorites : [];
  const recommendation = useMemo(() => getRecommendations(menus, filterIds, seed, 3), [filterIds, seed]);
  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId) ?? null;

  const updateState = (recipe: (previous: LocalState) => LocalState) => setState((previous) => recipe(previous));
  const toggleFridge = (id: string) => updateState((previous) => ({ ...previous, fridge: toggle(previous.fridge, id) }));
  const toggleFavorite = (id: string) => updateState((previous) => ({ ...previous, favorites: toggle(previous.favorites, id) }));
  const toggleSavedMenu = (id: string) => updateState((previous) => ({ ...previous, savedMenus: toggle(previous.savedMenus, id) }));
  const savedMenus = menus.filter((menu) => state.savedMenus.includes(menu.id));
  const favoriteFoods = foodItems.filter((food) => state.favorites.includes(food.id));

  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="eyebrow">저포드맵 한 끼 추천</p>
        <h1>오늘 한 끼 메뉴를 골라보세요</h1>
        <p>기본 추천을 받거나 재료 필터를 선택하세요. 식품 분류와 섭취량은 출처 검토 전인 프로토타입 정보입니다.</p>
      </section>

      {tab === '메뉴' && (
        <section className="screen-section">
          <div className="section-title">
            <div>
              <p className="eyebrow">한 끼 메뉴 추천</p>
              <h2>추천 메뉴 · 샘플</h2>
            </div>
            <button className="primary" type="button" onClick={() => setSeed((value) => value + 7)}>메뉴 3개 추천받기</button>
          </div>

          <div className="filter-card" aria-label="재료로 찾아보기">
            <h3>재료로 찾아보기</h3>
            <p>냉장고 재료 또는 좋아하는 재료 중 하나만 적용합니다.</p>
            <div className="segmented">
              <button type="button" className={filterMode === 'none' ? 'active' : ''} onClick={() => setFilterMode('none')}>필터 해제</button>
              <button type="button" className={filterMode === 'fridge' ? 'active' : ''} onClick={() => setFilterMode('fridge')}>냉장고 재료 필터</button>
              <button type="button" className={filterMode === 'favorites' ? 'active' : ''} onClick={() => setFilterMode('favorites')}>좋아하는 재료 필터</button>
            </div>
            {filterMode !== 'none' && filterIds.length === 0 && <p className="notice">선택한 목록이 비어 있어 기본 추천처럼 표시됩니다.</p>}
            {recommendation.needsGeneration && (
              <p className="warning">조건에 맞는 등록 메뉴가 없습니다. AI 제공자, 검증 식품 목록, 자동 검사 기준이 미정이므로 생성 메뉴는 공개하지 않습니다.</p>
            )}
          </div>

          <div className="cards-grid">
            {recommendation.items.map((menu) => (
              <MenuCard key={menu.id} menu={menu} saved={state.savedMenus.includes(menu.id)} onOpen={() => setSelectedMenuId(menu.id)} onToggleSave={() => toggleSavedMenu(menu.id)} />
            ))}
          </div>
          {selectedMenu && <RecipeDetail menu={selectedMenu} state={state} onClose={() => setSelectedMenuId(null)} onToggleSave={toggleSavedMenu} />}
        </section>
      )}

      {tab === '식품 분류' && (
        <section className="screen-section">
          <div className="section-title stacked">
            <p className="eyebrow">식품 분류</p>
            <h2>기본 식재료의 포드맵 분류와 1회 섭취량</h2>
            <p>소스와 가공식품은 제외했습니다. 출처와 사용 허가 조건이 확정되기 전에는 의료적 판단이나 보증으로 사용하지 마세요.</p>
          </div>
          <div className="list-stack">
            {foodItems.map((food) => <FoodRow key={food.id} food={food} state={state} onToggleFridge={toggleFridge} onToggleFavorite={toggleFavorite} />)}
          </div>
        </section>
      )}

      {tab === '냉장고' && (
        <section className="screen-section">
          <div className="section-title stacked">
            <p className="eyebrow">냉장고</p>
            <h2>보유 재료 목록 관리</h2>
            <p>보유 여부만 저장하며 수량은 저장하지 않습니다. 이 브라우저의 localStorage에만 남습니다.</p>
          </div>
          <div className="chip-panel">
            {foodItems.map((food) => <button key={food.id} type="button" className={state.fridge.includes(food.id) ? 'chip on' : 'chip'} onClick={() => toggleFridge(food.id)}>{food.name}</button>)}
          </div>
        </section>
      )}

      {tab === '즐겨찾기' && (
        <section className="screen-section">
          <div className="section-title stacked">
            <p className="eyebrow">즐겨찾기</p>
            <h2>좋아하는 재료와 저장한 메뉴·레시피</h2>
          </div>
          <div className="favorite-grid">
            <div className="recipe-box">
              <h3>좋아하는 재료</h3>
              {favoriteFoods.length === 0 ? <p>식품 분류에서 좋아하는 재료를 선택하세요.</p> : <ul>{favoriteFoods.map((food) => <li key={food.id}>{food.name} · {food.fodmap}</li>)}</ul>}
            </div>
            <div className="recipe-box">
              <h3>저장한 메뉴</h3>
              {savedMenus.length === 0 ? <p>추천 후보 카드나 레시피 상세에서 메뉴를 저장하세요.</p> : (
                <ul className="saved-list">{savedMenus.map((menu) => <li key={menu.id}><button type="button" onClick={() => { setTab('메뉴'); setSelectedMenuId(menu.id); }}>{menu.name} 레시피 열기</button></li>)}</ul>
              )}
            </div>
          </div>
        </section>
      )}

      <nav className="bottom-nav" aria-label="하단 탭">
        {(['메뉴', '식품 분류', '냉장고', '즐겨찾기'] as Tab[]).map((item) => <button key={item} type="button" className={tab === item ? 'current' : ''} onClick={() => setTab(item)}>{item}</button>)}
      </nav>
    </main>
  );
}
