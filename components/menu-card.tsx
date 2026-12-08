import Image from 'next/image';
import { foodItems } from '../lib/catalog';
import type { Menu } from '../lib/types';
import { Icon } from './icon';

// Juice photos illustrate the design; the existing recipe catalog remains authoritative.
export function menuImage(menu: Menu) {
  if (menu.mainIngredientIds.includes('salmon')) return '/juice/5.jpg';
  if (menu.mainIngredientIds.includes('buckwheat')) return '/juice/8.jpg';
  if (menu.mainIngredientIds.includes('chicken')) return '/juice/7.jpg';
  if (menu.mainIngredientIds.includes('beef')) return '/juice/10.jpg';
  if (menu.mainIngredientIds.includes('tofu')) return '/juice/6.jpg';
  if (menu.mainIngredientIds.includes('potato')) return '/juice/4.jpg';
  return '/juice/0.jpg';
}

export function IngredientPills({ ids }: { ids: string[] }) {
  const colors = ['mint', 'butter', 'sky', 'coral', 'lavender'];
  return (
    <>
      {ids.map((id, index) => (
        <span className={`ing-pill ing-${colors[index % colors.length]}`} key={id}>
          {foodItems.find((food) => food.id === id)?.name ?? id}
        </span>
      ))}
    </>
  );
}

export function MenuCard({
  menu,
  saved,
  eager = false,
  onOpen,
  onToggleSave,
}: {
  menu: Menu;
  saved: boolean;
  eager?: boolean;
  onOpen: () => void;
  onToggleSave: () => void;
}) {
  return (
    <article className="meal-card">
      <div className="meal-card-media">
        <button className="meal-open" type="button" onClick={onOpen} aria-label={`${menu.name} 레시피 보기`}>
          <Image src={menuImage(menu)} alt="" fill loading={eager ? 'eager' : 'lazy'} sizes="(max-width: 720px) 100vw, (max-width: 1024px) 50vw, 360px" />
        </button>
        <span className="photo-caption">연출 이미지</span>
        <button
          className={`fav-btn ${saved ? 'is-saved' : ''}`}
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={`${menu.name} ${saved ? '저장 해제' : '저장'}`}
        >
          <Icon name="heart" />
        </button>
      </div>
      <div className="meal-card-body">
        <div className="meal-meta">
          <span>1인분 레시피</span>
          <span>샘플 메뉴</span>
        </div>
        <h3 className="meal-title">
          <button type="button" onClick={onOpen}>
            {menu.name}
          </button>
        </h3>
        <p className="meal-desc">{menu.summary}</p>
        <div className="meal-tags">
          <IngredientPills ids={menu.mainIngredientIds} />
        </div>
      </div>
    </article>
  );
}
