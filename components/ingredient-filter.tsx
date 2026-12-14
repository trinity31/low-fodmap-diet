import { normalizeFoodQuery } from '../lib/food-client';
import { Icon } from './icon';
import { SelectedIngredients } from './selected-ingredients';

type Props = {
  foods: { id: string; name: string; aliases?: string[] }[];
  selectedIds: string[];
  query: string;
  onChange: (ids: string[]) => void;
  onQueryChange: (query: string) => void;
};

export function IngredientFilter({ foods, selectedIds, query, onChange, onQueryChange }: Props) {
  const selected = new Set(selectedIds);
  const search = normalizeFoodQuery(query);
  const choices = foods.filter((food) => [food.name, ...(food.aliases ?? [])]
    .some((name) => normalizeFoodQuery(name).includes(search)));
  return (
    <fieldset className="ingredient-filter">
      <legend className="sr-only">필터에 사용할 재료 직접 선택</legend>
      <div className="ingredient-filter-header">
        <p className="filter-hint">선택한 재료를 모두 포함하는 메뉴만 표시합니다.</p>
        <div className="ingredient-filter-actions">
          <span>선택 {selected.size}개</span>
          <button className="mode-btn" type="button" disabled={!selected.size} onClick={() => onChange([])}>선택 해제</button>
        </div>
      </div>
      <SelectedIngredients foods={foods} ids={selectedIds}
        onRemove={(id) => onChange(selectedIds.filter((item) => item !== id))}
        emptyMessage="아래 목록에서 재료를 1개 이상 선택해 주세요." />
      <div className="search-box ingredient-filter-search">
        <input type="search" aria-label="필터 재료 검색" placeholder="전체 재료에서 검색 (예: 계란, 두부)"
          value={query} maxLength={100} onChange={(event) => onQueryChange(event.currentTarget.value)} />
        <Icon name="search" />
      </div>
      {choices.length ? (
        <div className="ingredient-filter-choices" role="group" aria-label="선택 가능한 전체 재료">
          {choices.map((food) => {
            const checked = selected.has(food.id);
            return (
              <button key={food.id} className={`ingredient-filter-chip ${checked ? 'is-selected' : ''}`} type="button"
                aria-label={`${food.name} 필터`} aria-pressed={checked}
                onClick={() => onChange(checked ? selectedIds.filter((id) => id !== food.id) : [...selectedIds, food.id])}>
                <span aria-hidden="true">{checked ? '✓' : '+'}</span>{food.name}
              </button>
            );
          })}
        </div>
      ) : <p className="filter-hint" role="status">검색한 재료가 없어요. 다른 이름으로 검색해 주세요.</p>}
    </fieldset>
  );
}
