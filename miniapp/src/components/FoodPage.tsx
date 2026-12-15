import {useRef,useState} from 'react';
import {Button,SearchField} from '@toss/tds-mobile';
import {normalizeFoodQuery,type CatalogSnapshot,type FoodCatalogClient} from '../../../lib/food-client';
import type {FoodRecord} from '../../../lib/food-types';
import {openSource} from '../platform';
import {Empty,Grade,Icon,Notice,PageTitle,type NamedFood} from './shared';

type Props={client:FoodCatalogClient;snapshot:CatalogSnapshot;fallback:NamedFood[];fridge:string[];favorites:string[];disabled:boolean;onFridge:(id:string)=>void;onFavorite:(id:string)=>void};
function FoodDetails({food,onOpen}:{food:NamedFood&Partial<FoodRecord>;onOpen:(url:string)=>void}){
  return <details className="food-details"><summary>출처·기준 보기</summary>{food.note&&<p>{food.note}</p>}{food.checkedAt&&<p>확인일 {food.checkedAt.slice(0,10)}</p>}{food.sourceUrls?.map((url,index)=><button className="source-link" key={`${url}-${index}`} onClick={()=>onOpen(url)}>{new URL(url).hostname} ↗</button>)}</details>;
}
export function FoodPage({client,snapshot,fallback,fridge,favorites,disabled,onFridge,onFavorite}:Props){
  const composing=useRef(false),[sourceError,setSourceError]=useState('');
  const missing=!!snapshot.query.trim()&&snapshot.status==='ready'&&!snapshot.loading&&snapshot.total===0;
  const foods=snapshot.status==='error'?fallback.filter(food=>normalizeFoodQuery(`${food.name} ${food.category??''}`).includes(normalizeFoodQuery(snapshot.query))):snapshot.items;
  const source=(url:string)=>{setSourceError('');void openSource(url).catch(()=>setSourceError('출처를 열지 못했어요. 잠시 후 다시 시도해 주세요.'));};
  return <>
    <PageTitle title="식품 포드맵 분류" description="재료를 찾아 냉장고와 좋아요에 담아보세요."/>
    <form className="food-search" onSubmit={event=>{event.preventDefault();if(!composing.current)void client.search();}}>
      <SearchField aria-label="식품 검색" placeholder="식품을 검색하세요 (예: 양파, 두부)" value={snapshot.query} maxLength={80} onChange={event=>client.setQuery(event.target.value)} onDeleteClick={()=>client.setQuery('')} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={event=>{if(event.key==='Enter'&&(event.nativeEvent.isComposing||composing.current||event.keyCode===229))event.preventDefault();}}/>
      {missing&&<button className="request-button" type="button" disabled={snapshot.requesting||!/[가-힣]/u.test(snapshot.query)} onClick={()=>void client.requestAddition()}>{snapshot.requesting?'요청하는 중…':'결과 추가를 요청하세요'}</button>}
    </form>
    <div className="catalog-status" aria-live="polite">{snapshot.loading?<p>식품 정보를 불러오고 있어요…</p>:snapshot.status==='ready'?<p>총 {snapshot.total}개</p>:null}{snapshot.notice&&<p className="success"><Icon name="check"/>{snapshot.notice}</p>}</div>
    {snapshot.error&&<Notice onRetry={()=>void client.search()}>{/[가-힣]/u.test(snapshot.error)?snapshot.error:'식품 정보를 불러오지 못했어요. 다시 시도해 주세요.'}{snapshot.status==='error'&&' 저장된 식품 정보를 표시해요.'}</Notice>}
    {sourceError&&<Notice>{sourceError}</Notice>}
    <div className="food-list" aria-busy={snapshot.loading}>{foods.map(food=><article className="food-row" key={food.id}>
      <div className="food-row-heading"><h2>{food.name}</h2><Grade value={food.fodmap}/></div>
      <p className="food-portion">{food.category}{food.serving&&<> · 1회 {food.serving}</>}</p>
      <div className="food-actions"><Button size="small" color={fridge.includes(food.id)?'primary':'dark'} variant="weak" disabled={disabled} aria-label={`${food.name} 냉장고`} aria-pressed={fridge.includes(food.id)} onClick={()=>onFridge(food.id)}>냉장고 {fridge.includes(food.id)?'✓':'+'}</Button><Button size="small" color={favorites.includes(food.id)?'primary':'dark'} variant="weak" disabled={disabled} aria-label={`${food.name} 좋아요`} aria-pressed={favorites.includes(food.id)} onClick={()=>onFavorite(food.id)}>좋아요 {favorites.includes(food.id)?'♥':'♡'}</Button></div>
      <FoodDetails food={food} onOpen={source}/>
    </article>)}</div>
    {!snapshot.loading&&!foods.length&&<Empty title="검색한 식품이 없어요">다른 이름으로 검색하거나 추가를 요청해 주세요.</Empty>}
    {snapshot.status==='ready'&&snapshot.nextOffset<snapshot.total&&<Button display="full" variant="weak" size="large" disabled={snapshot.loading} onClick={()=>void client.loadMore()}>식품 더 보기</Button>}
  </>;
}
