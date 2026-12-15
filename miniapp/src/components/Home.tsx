import {useMemo,useState} from 'react';
import {SearchField} from '@toss/tds-mobile';
import type {Menu} from '../../../lib/types';
import {selectHomeMenus,type FilterMode} from '../home-menus';
import {normalizeFoodQuery} from '../../../lib/food-client';
import {MenuCard} from './MenuCard';
import {BackToTop} from './BackToTop';
import {Empty,Icon,PageTitle,type NamedFood} from './shared';

export type {FilterMode} from '../home-menus';
type Props={menus:Menu[];foods:Map<string,NamedFood>;fridge:string[];favorites:string[];savedMenus:string[];disabled:boolean;mode:FilterMode;selected:string[];onMode:(mode:FilterMode)=>void;onSelect:(id:string)=>void;onFoodSearch:()=>void;onOpen:(id:string)=>void;onSave:(id:string)=>void};
export function Home(props:Props){
  const {menus,foods,fridge,favorites,savedMenus,mode,selected,disabled}=props;
  const [query,setQuery]=useState('');
  const filterIds=mode==='fridge'?fridge:mode==='favorites'?favorites:mode==='ingredients'?selected:[];
  const results=useMemo(()=>selectHomeMenus(menus,mode,filterIds),[menus,mode,filterIds]);
  const emptySelection=(mode==='fridge'||mode==='favorites')&&!filterIds.length;
  const candidates=[...foods.values()].filter(food=>!selected.includes(food.id)&&normalizeFoodQuery(food.name).includes(normalizeFoodQuery(query))).slice(0,query?30:12);
  return <>
    <PageTitle title="오늘, 속편한 한 끼"/>
    <section className="filters" aria-label="메뉴 재료 필터">
      <div className="filter-modes" role="group" aria-label="추천 기준">{([['none','전체'],['fridge','냉장고'],['favorites','즐겨찾기'],['ingredients','직접선택']] as const).map(([value,label])=><button key={value} className={mode===value?'is-active':''} aria-pressed={mode===value} onClick={()=>props.onMode(value)}>{label}</button>)}</div>
      {mode==='ingredients'?<div className="ingredient-picker">
        <p>선택한 재료가 <strong>모두 들어간 메뉴</strong>를 찾아요.</p>
        <SearchField aria-label="추천할 재료 검색" placeholder="재료 이름을 검색해 보세요" value={query} onChange={event=>setQuery(event.target.value)} onDeleteClick={()=>setQuery('')}/>
        {!!selected.length&&<div className="ingredient-chips selected-chips" aria-label="선택한 재료">{selected.map(id=><button key={id} aria-label={`${foods.get(id)?.name??'선택 재료'} 선택 해제`} onClick={()=>props.onSelect(id)}>{foods.get(id)?.name??'선택 재료'}<Icon name="close"/></button>)}</div>}
        <div className="ingredient-chips" aria-label="선택할 수 있는 재료">{candidates.map(food=><button key={food.id} onClick={()=>props.onSelect(food.id)}>{food.name}<span aria-hidden="true">+</span></button>)}</div>
        {!candidates.length&&<p className="muted">다른 재료 이름으로 검색해 보세요.</p>}
      </div>:mode!=='none'&&!!filterIds.length?<div className="filter-summary"><p className="selected-summary">{filterIds.map(id=>foods.get(id)?.name??'저장된 재료').join(' · ')}</p></div>:null}
    </section>
    <p className="result-count">메뉴 {results.length}개</p>
    {results.length?<div className="menu-grid">{results.map((menu,index)=><MenuCard key={menu.id} menu={menu} foods={foods} saved={savedMenus.includes(menu.id)} disabled={disabled} eager={index===0} onOpen={()=>props.onOpen(menu.id)} onSave={()=>props.onSave(menu.id)}/>)}</div>:emptySelection?<section className="home-empty"><Empty title={mode==='fridge'?'냉장고에 담아둔 재료가 없어요.':'즐겨찾기에 담아둔 재료가 없어요.'} action="식품 분류에서 추가하기" onAction={props.onFoodSearch}>식품 분류에서 추가해 주세요.</Empty></section>:<Empty title={mode==='ingredients'&&!selected.length?'재료를 선택해 주세요':'조건에 맞는 메뉴가 없어요'} action={mode==='ingredients'&&selected.length?'전체 메뉴 보기':'식품 찾아보기'} onAction={()=>mode==='ingredients'&&selected.length?props.onMode('none'):props.onFoodSearch()}>재료를 바꾸거나 다른 메뉴를 살펴보세요.</Empty>}
    <BackToTop/>
  </>;
}
