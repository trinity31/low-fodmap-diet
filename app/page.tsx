'use client';

import { useEffect, useMemo, useState } from 'react';
import { menuFoods, menus as registeredMenus } from '../lib/catalog';
import { useMenuCatalog } from '../components/use-menu-catalog';
import { filterMenusByIngredients, getRecommendations } from '../lib/recommendation';
import { Icon, type IconName } from '../components/icon';
import { IngredientPills, MenuCard } from '../components/menu-card';
import { RecipeDetail } from '../components/recipe-detail';
import { FoodCatalog, useFoodCatalog } from '../components/food-catalog';
import { SelectedIngredients } from '../components/selected-ingredients';
import { IngredientFilter } from '../components/ingredient-filter';

const STORAGE_VERSION = 1;
const EMPTY_STATE = {
  version: STORAGE_VERSION,
  fridge: [] as string[],
  favorites: [] as string[],
  savedMenus: [] as string[],
};
type Tab = '메뉴' | '식품 분류' | '냉장고' | '즐겨찾기';
type FilterMode = 'none' | 'fridge' | 'favorites' | 'ingredients';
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
  const {menus,foods:publishedFoods,error:menuError,reload:reloadMenus} = useMenuCatalog(registeredMenus);
  const [tab, setTab] = useState<Tab>('메뉴');
  const [state, setState] = useState<LocalState>(EMPTY_STATE);
  const [filterMode, setFilterMode] = useState<FilterMode>('none');
  const [selectedFilterIds, setSelectedFilterIds] = useState<string[]>([]);
  const [ingredientQuery, setIngredientQuery] = useState('');
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const { client: foodClient, snapshot: foodCatalog } = useFoodCatalog([...state.fridge, ...state.favorites], hydrated);
  const allMenuFoods = useMemo(() => [...new Map([...menuFoods,...publishedFoods,...foodCatalog.records].map(food=>[food.id,food])).values()],[publishedFoods,foodCatalog.records]);
  const ingredientChoices = useMemo(() => foodCatalog.status === 'error'
    ? [...new Map([...menuFoods, ...foodCatalog.records].map((food) => [food.id, food])).values()]
    : foodCatalog.records, [foodCatalog.records, foodCatalog.status]);
  const selectionFoods = useMemo(() => {
    const known = new Map(ingredientChoices.map((food) => [food.id, { id: food.id, name: food.name }]));
    for (const id of [...state.fridge, ...state.favorites]) {
      if (!known.has(id)) known.set(id, { id, name: menuFoods.find((food) => food.id === id)?.name ?? `${id} (저장된 재료)` });
    }
    return [...known.values()];
  }, [ingredientChoices, state.fridge, state.favorites]);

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

  const sourceFilterIds = filterMode === 'fridge' ? state.fridge : filterMode === 'favorites' ? state.favorites : [];
  const filterIds = filterMode === 'ingredients' ? selectedFilterIds : sourceFilterIds;
  const filterAllIngredients = filterMode === 'ingredients';
  const selectionRequired = filterAllIngredients && filterIds.length === 0;
  const recommendation = useMemo(() => {
    if (filterAllIngredients) {
      const items = filterMenusByIngredients(menus, filterIds);
      return { items, needsGeneration: filterIds.length > 0 && items.length === 0 };
    }
    return getRecommendations(menus, filterIds, 11, menus.length);
  }, [filterIds, filterAllIngredients, menus]);
  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId) ?? null;

  const selectFilterMode = (mode: FilterMode) => {
    setFilterMode(mode);
  };

  const updateState = (recipe: (previous: LocalState) => LocalState) => setState((previous) => recipe(previous));
  const toggleFridge = (id: string) =>
    updateState((previous) => ({ ...previous, fridge: toggle(previous.fridge, id) }));
  const toggleFavorite = (id: string) =>
    updateState((previous) => ({ ...previous, favorites: toggle(previous.favorites, id) }));
  const removeFridge = (id: string) =>
    updateState((previous) => ({ ...previous, fridge: previous.fridge.filter((item) => item !== id) }));
  const removeFavorite = (id: string) =>
    updateState((previous) => ({ ...previous, favorites: previous.favorites.filter((item) => item !== id) }));
  const toggleSavedMenu = (id: string) =>
    updateState((previous) => ({ ...previous, savedMenus: toggle(previous.savedMenus, id) }));
  const savedMenus = menus.filter((menu) => state.savedMenus.includes(menu.id));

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
        {(tab === '냉장고' || tab === '즐겨찾기') && foodCatalog.status === 'error' && (
          <p className="warning" role="alert">{foodCatalog.error} 기존 오프라인 목록과 저장된 재료를 표시합니다.</p>
        )}
        {tab === '메뉴' && (
          <section aria-label="오늘의 메뉴 추천">
            {menuError&&<p className="warning" role="alert">{menuError} 기존 메뉴를 표시합니다. <button className="mode-btn" type="button" onClick={reloadMenus}>다시 시도</button></p>}
            <div className="home-top">
              <div className="home-title-group">
                <h1>오늘의 저포드맵 한 끼</h1>
                <p>{filterAllIngredients
                  ? '선택한 재료가 모두 들어간 메뉴를 찾아보세요.'
                  : <>오늘 한 끼 메뉴를 골라보세요. 1인분 메뉴 {menus.length}가지를 모두 살펴보세요.</>}</p>
              </div>
            </div>
            <div className="filter-panel">
              <div className="filter-modes" role="group" aria-label="재료 필터 선택">
                <span className="filter-label">재료 필터</span>
                <button
                  className={`mode-btn ${filterMode === 'none' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'none'}
                  onClick={() => selectFilterMode('none')}
                >
                  전체 추천
                </button>
                <button
                  className={`mode-btn ${filterMode === 'fridge' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'fridge'}
                  onClick={() => selectFilterMode('fridge')}
                >
                  <Icon name="fridge" />
                  냉장고 재료
                </button>
                <button
                  className={`mode-btn ${filterMode === 'favorites' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'favorites'}
                  onClick={() => selectFilterMode('favorites')}
                >
                  <Icon name="heart" />
                  좋아하는 재료
                </button>
                <button
                  className={`mode-btn ${filterMode === 'ingredients' ? 'is-active' : ''}`}
                  type="button"
                  aria-pressed={filterMode === 'ingredients'}
                  onClick={() => selectFilterMode('ingredients')}
                >
                  <Icon name="search" />
                  재료 직접 선택
                </button>
              </div>
              {filterAllIngredients ? (
                <>
                  {foodCatalog.status === 'loading' && !ingredientChoices.length && <p className="filter-hint" role="status">재료 목록을 불러오는 중…</p>}
                  {foodCatalog.status === 'error' && <p className="warning" role="alert">{foodCatalog.error} 저장된 재료 목록을 표시합니다.</p>}
                  <IngredientFilter foods={ingredientChoices} selectedIds={selectedFilterIds}
                    query={ingredientQuery} onChange={setSelectedFilterIds} onQueryChange={setIngredientQuery} />
                </>
              ) : filterMode === 'none' ? (
                <p className="filter-hint">등록된 메뉴에서 골고루 추천해 드려요.</p>
              ) : (
                <div className="active-ingredients">
                  {sourceFilterIds.length ? <IngredientPills foods={selectionFoods} ids={sourceFilterIds} />
                    : <p className="filter-hint">담은 재료가 없어요. 식품 분류에서 재료를 추가해 주세요.</p>}
                </div>
              )}
            </div>
            {filterAllIngredients && filterIds.length > 0 && (
              <p className="ingredient-filter-result" role="status">선택한 재료를 모두 포함하는 메뉴 총 {recommendation.items.length}개</p>
            )}
            {selectionRequired && (
              <div className="empty-state" role="status">
                <Icon name="search" />
                <h2>재료를 1개 이상 선택해 주세요</h2>
                <p>전체 재료 목록에서 검색하거나 골라 주세요. 냉장고에 담지 않은 재료도 선택할 수 있어요.</p>
              </div>
            )}
            {recommendation.needsGeneration && (
              <div className="empty-state" role="status">
                <Icon name="search" />
                <h2>{filterAllIngredients ? '선택한 재료를 모두 포함하는 메뉴가 없어요' : '조건에 맞는 등록 메뉴가 없어요'}</h2>
                <p>{filterAllIngredients ? '선택한 재료를 줄이거나 전체 추천을 선택해 주세요.' : '재료를 바꾸거나 전체 추천을 선택해 주세요.'}</p>
                <button className="mode-btn is-active" type="button" onClick={() => selectFilterMode('none')}>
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
                  foods={allMenuFoods}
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
          <FoodCatalog client={foodClient} snapshot={foodCatalog} fridge={state.fridge} favorites={state.favorites}
            onToggleFridge={toggleFridge} onToggleFavorite={toggleFavorite} fallback={menuFoods} />
        )}

        {tab === '냉장고' && (
          <section>
            <div className="section-header">
              <div>
                <h1>냉장고 보유 재료</h1>
                <p className="section-description">냉장고에 담은 재료를 확인하고 관리하세요.</p>
              </div>
              <span className="status-pill">총 {state.fridge.length}개</span>
            </div>
            <button className="mode-btn catalog-more" type="button" onClick={() => setTab('식품 분류')}>재료 검색·추가</button>
            <div className="chip-board">
              <SelectedIngredients foods={selectionFoods} ids={state.fridge} onRemove={removeFridge}
                emptyMessage="냉장고에 담은 재료가 없어요." />
            </div>
            <p className="section-description">
              보유 여부만 이 브라우저에 저장됩니다. 수량은 저장하지 않으며 다른 기기와 동기화되지 않습니다.
            </p>
            <button
              className="cta-recommend section-cta"
              type="button"
              onClick={() => {
                selectFilterMode('fridge');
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
              <span className="status-pill">총 {state.favorites.length}개</span>
            </div>
            <div className="chip-board favorites-board">
              <SelectedIngredients foods={selectionFoods} ids={state.favorites} onRemove={removeFavorite}
                emptyMessage="좋아하는 재료가 없어요." />
            </div>
            <button className="mode-btn catalog-more" type="button" onClick={() => setTab('식품 분류')}>재료 검색·추가</button>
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
                    foods={allMenuFoods}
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
          <p>섭취량과 개인 반응에 따라 다를 수 있으며, 의료적 조언이나 저포드맵 적합성 보증을 제공하지 않습니다.</p>
        </footer>
      </main>
      {selectedMenu && (
        <RecipeDetail
          key={selectedMenu.id}
          menu={selectedMenu}
          foods={allMenuFoods}
          fridge={state.fridge}
          saved={state.savedMenus.includes(selectedMenu.id)}
          onClose={() => setSelectedMenuId(null)}
          onToggleSave={() => toggleSavedMenu(selectedMenu.id)}
        />
      )}
    </>
  );
}
