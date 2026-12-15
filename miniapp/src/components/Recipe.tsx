import {Button} from '@toss/tds-mobile';
import type {Menu} from '../../../lib/types';
import {MenuPhoto,Icon,type NamedFood} from './shared';

export function Recipe({menu,foods,fridge,saved,disabled,onSave}:{menu:Menu;foods:Map<string,NamedFood>;fridge:string[];saved:boolean;disabled:boolean;onSave:()=>void}){
  const groups=[{title:'보유한 재료',items:menu.ingredients.filter(item=>fridge.includes(item.id))},{title:'추가로 준비할 재료',items:menu.ingredients.filter(item=>!fridge.includes(item.id))}];
  return <article className="recipe">
    <MenuPhoto src={menu.imageSrc} name={menu.name} eager/>
    <header className="page-heading"><p className="eyebrow">1인분 레시피</p><h1 tabIndex={-1}>{menu.name}</h1><p>{menu.summary}</p></header>
    {menu.note&&<p className="recipe-note">{menu.note}</p>}
    <div className="recipe-sections">{groups.map((group,index)=><section className="recipe-group" key={group.title}><h2>{group.title}<span>{group.items.length}개</span></h2>{group.items.length?<ul>{group.items.map(item=><li key={item.id}><span>{index===0&&<Icon name="check"/>}{foods.get(item.id)?.name??'재료 정보 확인 중'}</span><strong>{item.amount}</strong></li>)}</ul>:<p className="muted">{index===0?'이 메뉴에 사용할 보유 재료가 없어요.':'추가로 준비할 재료가 없어요.'}</p>}</section>)}</div>
    <section className="steps"><h2>이렇게 만들어 보세요</h2><ol>{menu.steps.map((step,index)=><li key={`${index}-${step}`}><span className="step-number">{index+1}</span><p>{step}</p></li>)}</ol></section>
    <Button display="full" size="large" disabled={disabled} onClick={onSave}>{saved?'저장한 메뉴 해제':'메뉴 저장하기'}</Button>
  </article>;
}
