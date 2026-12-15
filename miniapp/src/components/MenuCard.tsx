import type {Menu} from '../../../lib/types';
import {Icon,MenuPhoto,type NamedFood} from './shared';

export function MenuCard({menu,foods,saved,disabled,eager,onOpen,onSave}:{menu:Menu;foods:Map<string,NamedFood>;saved:boolean;disabled:boolean;eager?:boolean;onOpen:()=>void;onSave:()=>void}){
  return <article className="menu-card">
    <div className="menu-media"><button className="open-photo" onClick={onOpen} aria-label={`${menu.name} 레시피 보기`}><MenuPhoto src={menu.imageSrc} name={menu.name} eager={eager}/></button><button className={`save-button ${saved?'is-saved':''}`} aria-label={`${menu.name} ${saved?'저장 해제':'저장'}`} aria-pressed={saved} disabled={disabled} onClick={onSave}><Icon name="heart"/></button></div>
    <div className="menu-copy"><p className="eyebrow">1인분 레시피</p><h2><button onClick={onOpen}>{menu.name}</button></h2><p className="menu-summary">{menu.summary}</p><p className="menu-ingredients">{menu.mainIngredientIds.map(id=>foods.get(id)?.name??'재료 정보 확인 중').join(' · ')}</p></div>
  </article>;
}
