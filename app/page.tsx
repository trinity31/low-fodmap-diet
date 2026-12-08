'use client';

import { useEffect, useMemo, useState } from 'react';
import { foodItems, menus } from '../lib/catalog';
import { getRecommendations } from '../lib/recommendation';
import { Icon, type IconName } from '../components/icon';
import { MenuCard, IngredientPills } from '../components/menu-card';
import { RecipeDetail } from '../components/recipe-detail';

const STORAGE_VERSION = 1;
const EMPTY_STATE = {
  version: STORAGE_VERSION,
  fridge: [] as string[],
  favorites: [] as string[],
  savedMenus: [] as string[],
};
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
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((id: unknown) => typeof id === 'string')
        : [],
      savedMenus: Array.isArray(parsed.savedMenus)
        ? parsed.savedMenus.filter((id: unknown) => typeof id === 'string')
        : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export default function Page() {
  const [tab, setTab] = useState<Tab>('메뉴');
  const [state, setState] = useState<LocalState>(EMPTY_STATE);
  const [filterMode, setFilterMode] = useState<FilterMode>('none');
  const [seed, setSeed] = useState(11);
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readLocalState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem('lowfodmap-state', JSON.stringify(state));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [hydrated, state]);

  const filterIds = filterMode === 'fridge' ? state.fridge : filterMode === 'favorites' ? state.favorites : [];
  const recommendation = useMemo(() => getRecommendations(menus, filterIds, seed, 3), [filterIds, seed]);
  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId) ?? null;

  const updateState = (recipe: (previous: LocalState) => LocalState) => setState((previous) => recipe(previous));
  const toggleFridge = (id: string) =>
    updateState((previous) => ({ ...previous, fridge: toggle(previous.fridge, id) }));
  const toggleFavorite = (id: string) =>
    updateState((previous) => ({ ...previous, favorites: toggle(previous.favorites, id) }));
  const toggleSavedMenu = (id: string) =>
    updateState((previous) => ({ ...previous, savedMenus: toggle(previous.savedMenus, id) }));
  const savedMenus = menus.filter((menu) => state.savedMenus.includes(menu.id));
  const visibleFoods = foodItems.filter(
    (food) => food.name.includes(query.trim()) || food.category.includes(query.trim()),
  );
  const activeIngredients = filterMode === 'none' ? [] : filterIds;
  const navItems: { tab: Tab; label: string; icon: IconName }[] = [
    { tab: '메뉴', label: '홈', icon: 'home' },
    { tab: '식품 분류', label: '식품 분류', icon: 'search' },
    { tab: '냉장고', label: '냉장고', icon: 'fridge' },
    { tab: '즐겨찾기', label: '즐겨찾기', icon: 'heart' },
  ];

  return (
    <>
      <a className="skip-link" href="#main-content">
        본문으로 바로가기
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <button className="wordmark" type="button" aria-label="속편한끼 홈" onClick={() => setTab('메뉴')}>
            <svg className="wordmark-symbol" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <rect width="36" height="36" rx="13" fill="currentColor" />
              <g stroke="#171717" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 19h20a10 10 0 0 1-20 0ZM14 29h8M18 19v-7" />
                <path d="M18 14c-5 0-7-3-7-6 5 0 7 3 7 6ZM18 12c0-4 3-6 7-6 0 4-3 6-7 6Z" />
              </g>
            </svg>
            <span className="wordmark-ko">속편한<span className="wordmark-accent">끼</span></span>
          </button>
          <nav className="app-nav bottom-nav" aria-label="주요 메뉴">
            {navItems.map((item) => (
              <button
                key={item.tab}
                className={`nav-tab ${tab === item.tab ? 'is-active' : ''}`}
                aria-current={tab === item.tab ? 'page' : undefined}
                type="button"
                onClick={() => setTab(item.tab)}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            ))}
          </nav>
          <div className="header-status">
            <button className="status-pill" type="button" onClick={() => setTab('냉장고')}>
              <span className="status-dot" />
              냉장고 재료 <strong>{state.fridge.length}</strong>개
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="app-main">
        {storageError && (
          <p className="warning" role="alert">
            브라우저 저장 공간에 접근할 수 없어 변경 내용을 저장하지 못했어요. 현재 화면에서는 계속 사용할 수 있습니다.
          </p>
        )}
        {tab === '메뉴' && (
          <section aria-label="오늘의 메뉴 추천">
            <div className="home-top">
              <div className="home-title-group">
                <h1>오늘의 저포드맵 한 끼</h1>
                <p>오늘 한 끼 메뉴를 골라보세요. 나에게 맞는 1인분 추천 메뉴 3가지</p>
              </div>
              <button className="cta-recommend" type="button" onClick={() => setSeed((value) => value + 7)}>
                <Icon name="refresh" />
                메뉴 3개 추천받기
              </button>
            </div>
            <div className="filter-panel">
              <div className="filter-modes" role="group" aria-label="재료 필터 선택">
                <span className="filter-label">재료 필터</span>
                <button
                  className={`mode-btn ${filterMode === 'none' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'none'}
                  onClick={() => setFilterMode('none')}
                >
                  전체 추천
                </button>
                <button
                  className={`mode-btn ${filterMode === 'fridge' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'fridge'}
                  onClick={() => setFilterMode('fridge')}
                >
                  <Icon name="fridge" />
                  냉장고 재료
                </button>
                <button
                  className={`mode-btn ${filterMode === 'favorites' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'favorites'}
                  onClick={() => setFilterMode('favorites')}
                >
                  <Icon name="heart" />
                  좋아하는 재료
                </button>
              </div>
              <div className="active-ingredients" aria-live="polite">
                {activeIngredients.length ? (
                  <IngredientPills ids={activeIngredients} />
                ) : (
                  <p className="filter-hint">
                    {filterMode === 'none'
                      ? '등록된 메뉴에서 골고루 추천해 드려요.'
                      : '선택한 목록이 비어 있어 전체 메뉴에서 추천해 드려요.'}
                  </p>
                )}
              </div>
            </div>
            {recommendation.needsGeneration && (
              <div className="empty-state" role="status">
                <Icon name="search" />
                <h2>조건에 맞는 등록 메뉴가 없어요</h2>
                <p>재료를 바꾸거나 전체 추천을 선택해 주세요. AI 메뉴 생성은 아직 준비 중입니다.</p>
                <button className="mode-btn is-active" type="button" onClick={() => setFilterMode('none')}>
                  전체 추천 보기
                </button>
              </div>
            )}
            <h2 className="sr-only">추천 메뉴</h2>
            <div className="meal-grid" aria-live="polite">
              {recommendation.items.map((menu, index) => (
                <MenuCard
                  key={menu.id}
                  menu={menu}
                  eager={index === 0}
                  saved={state.savedMenus.includes(menu.id)}
                  onOpen={() => setSelectedMenuId(menu.id)}
                  onToggleSave={() => toggleSavedMenu(menu.id)}
                />
              ))}
            </div>
          </section>
        )}

        {tab === '식품 분류' && (
          <section>
            <div className="section-header">
              <div>
                <h1>식품 포드맵 분류</h1>
                <p className="section-description">기본 식재료의 분류와 1회 섭취량을 살펴보세요.</p>
              </div>
              <div className="search-box">
                <input
                  type="search"
                  aria-label="식품 검색"
                  placeholder="식품을 검색하세요 (예: 양파, 두부)"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <span className="search-circle" aria-hidden="true">
                  <Icon name="search" />
                </span>
              </div>
            </div>
            <p className="data-notice">
              출처와 사용 허가 조건이 확정되기 전인 샘플 정보입니다. 의료적 판단이나 보증으로 사용하지 마세요. 소스와
              가공식품은 제외했습니다.
            </p>
            <div className="fodmap-grid">
              {visibleFoods.map((food) => (
                <article className="fodmap-row" key={food.id}>
                  <div className="food-info">
                    <h2 className="fodmap-name">{food.name}</h2>
                    <p className="fodmap-portion">
                      {food.category} · 1회 {food.serving}
                    </p>
                    <p className="food-note">{food.note}</p>
                  </div>
                  <span
                    className={`fodmap-badge badge-${food.fodmap === '저포드맵' ? 'low' : food.fodmap === '주의' ? 'mid' : 'high'}`}
                  >
                    {food.fodmap}
                  </span>
                  <div className="food-actions">
                    <button
                      className={`toggle-chip ${state.fridge.includes(food.id) ? 'is-checked' : ''}`}
                      type="button"
                      aria-pressed={state.fridge.includes(food.id)}
                      onClick={() => toggleFridge(food.id)}
                    >
                      냉장고 {state.fridge.includes(food.id) ? '✓' : '+'}
                    </button>
                    <button
                      className={`toggle-chip ${state.favorites.includes(food.id) ? 'is-fav' : ''}`}
                      type="button"
                      aria-pressed={state.favorites.includes(food.id)}
                      onClick={() => toggleFavorite(food.id)}
                    >
                      좋아요 {state.favorites.includes(food.id) ? '♥' : '♡'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {visibleFoods.length === 0 && (
              <p className="empty-state" role="status">
                검색한 식품이 없어요. 다른 이름으로 찾아보세요.
              </p>
            )}
          </section>
        )}

        {tab === '냉장고' && (
          <section>
            <div className="section-header">
              <div>
                <h1>냉장고 보유 재료</h1>
                <p className="section-description">가지고 있는 재료를 선택하면 한 끼를 고르기 쉬워져요.</p>
              </div>
              <span className="status-pill">총 {state.fridge.length}개</span>
            </div>
            <div className="chip-board">
              {foodItems.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  className={`toggle-chip ${state.fridge.includes(food.id) ? 'is-checked' : ''}`}
                  aria-pressed={state.fridge.includes(food.id)}
                  onClick={() => toggleFridge(food.id)}
                >
                  {state.fridge.includes(food.id) ? '✓ ' : '+ '}
                  {food.name}
                </button>
              ))}
            </div>
            <p className="section-description">
              보유 여부만 이 브라우저에 저장됩니다. 수량은 저장하지 않으며 다른 기기와 동기화되지 않습니다.
            </p>
            <button
              className="cta-recommend section-cta"
              type="button"
              onClick={() => {
                setFilterMode('fridge');
                setTab('메뉴');
              }}
            >
              <Icon name="arrow" />이 재료로 메뉴 추천받기
            </button>
          </section>
        )}

        {tab === '즐겨찾기' && (
          <section>
            <div className="section-header">
              <div>
                <h1>좋아하는 재료</h1>
                <p className="section-description">자주 먹는 재료를 모아 나에게 맞는 메뉴를 찾아보세요.</p>
              </div>
            </div>
            <div className="chip-board favorites-board">
              {foodItems.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  className={`toggle-chip ${state.favorites.includes(food.id) ? 'is-fav' : ''}`}
                  aria-pressed={state.favorites.includes(food.id)}
                  onClick={() => toggleFavorite(food.id)}
                >
                  {state.favorites.includes(food.id) ? '♥ ' : '♡ '}
                  {food.name}
                </button>
              ))}
            </div>
            <div className="section-header">
              <h2>
                저장한 메뉴·레시피 <span className="count-label">{savedMenus.length}</span>
              </h2>
            </div>
            {savedMenus.length ? (
              <div className="meal-grid">
                {savedMenus.map((menu) => (
                  <MenuCard
                    key={menu.id}
                    menu={menu}
                    saved
                    onOpen={() => setSelectedMenuId(menu.id)}
                    onToggleSave={() => toggleSavedMenu(menu.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Icon name="heart" />
                <p>
                  아직 저장한 메뉴가 없어요.
                  <br />
                  추천 카드의 하트를 눌러 담아보세요.
                </p>
                <button className="mode-btn" type="button" onClick={() => setTab('메뉴')}>
                  메뉴 둘러보기
                </button>
              </div>
            )}
          </section>
        )}
        <footer className="app-footer">
          <p>식품 분류와 섭취량은 출처 검토 전인 프로토타입 정보입니다.</p>
          <p>섭취량과 개인 반응에 따라 다를 수 있으며, 의료적 조언이나 저포드맵 적합성 보증을 제공하지 않습니다.</p>
        </footer>
      </main>
      {selectedMenu && (
        <RecipeDetail
          key={selectedMenu.id}
          menu={selectedMenu}
          fridge={state.fridge}
          saved={state.savedMenus.includes(selectedMenu.id)}
          onClose={() => setSelectedMenuId(null)}
          onToggleSave={() => toggleSavedMenu(selectedMenu.id)}
        />
      )}
    </>
  );
}
