import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { menuFoods } from '../lib/catalog';
import type { Menu } from '../lib/types';
import { Icon } from './icon';

export function RecipeDetail({
  menu,
  fridge,
  saved,
  onClose,
  onToggleSave,
  foods = menuFoods,
}: {
  menu: Menu;
  fridge: string[];
  saved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  foods?: {id:string;name:string}[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  const owned = menu.ingredients.filter((item) => fridge.includes(item.id));
  const needed = menu.ingredients.filter((item) => !fridge.includes(item.id));

  return (
    <dialog
      className="recipe-dialog"
      ref={dialogRef}
      aria-labelledby="recipe-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="recipe-modal">
        <div className="modal-hero">
          <Image src={menu.imageSrc} alt={menu.imageSrc === '/menus/recipe-placeholder.svg' ? '' : `${menu.name} AI 생성 이미지`} fill sizes="(max-width: 720px) 100vw, 760px" />
          <span className="photo-caption">{menu.imageSrc === '/menus/recipe-placeholder.svg' ? '사진 준비 중' : 'AI 생성 이미지'}</span>
          <button className="modal-close" type="button" onClick={onClose} aria-label="레시피 닫기">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-head">
            <div>
              <h2 id="recipe-title">{menu.name}</h2>
              <p className="modal-sub">1인분 · 샘플 레시피</p>
            </div>
            <button
              className={`modal-fav-pill ${saved ? 'is-saved' : ''}`}
              type="button"
              onClick={onToggleSave}
              aria-pressed={saved}
            >
              <Icon name="heart" />
              {saved ? '저장됨' : '즐겨찾기'}
            </button>
          </div>
          <p className="recipe-summary">{menu.summary}</p>
          {menu.note && <p className="data-notice">{menu.note}</p>}
          <div className="ingredient-sections">
            {[
              { title: '보유 재료', items: owned },
              { title: '추가로 준비할 재료', items: needed },
            ].map((group) => (
              <section key={group.title} className="ingredient-group">
                <h3 className="recipe-section-title">{group.title}</h3>
                {group.items.length ? (
                  <ul className="recipe-ing-list">
                    {group.items.map((item) => (
                      <li className="ing-pill ing-mint" key={item.id}>
                        {foods.find((food) => food.id === item.id)?.name ?? menuFoods.find((food) => food.id === item.id)?.name ?? item.id} · {item.amount}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-inline">
                    {group.title === '보유 재료' ? '냉장고에 등록된 재료가 없어요.' : '모든 재료를 가지고 있어요.'}
                  </p>
                )}
              </section>
            ))}
          </div>
          <h3 className="recipe-section-title">만드는 법</h3>
          <ol className="recipe-steps">
            {menu.steps.map((step, index) => (
              <li key={step}>
                <span className="step-num">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="data-notice">식품별 분류를 참고한 조리 예시입니다. 표기량은 조리용이며, 완성 메뉴와 섭취량의 저포드맵 적합성은 검증되지 않았습니다.</p>
        </div>
      </div>
    </dialog>
  );
}
