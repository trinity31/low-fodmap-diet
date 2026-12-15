import {useEffect,useMemo,useState} from 'react';
import {Button} from '@toss/tds-mobile';
import {menuFoods} from '../../lib/catalog';
import {Home,type FilterMode} from './components/Home';
import {FoodPage} from './components/FoodPage';
import {Recipe} from './components/Recipe';
import {SelectedFoods} from './components/SelectedFoods';
import {MenuCard} from './components/MenuCard';
import {Empty,Icon,Notice,PageTitle,type IconName,type NamedFood} from './components/shared';
import {personalStore} from './platform';
import {useCatalog} from './use-catalog';
import {useNavigation} from './use-navigation';
import type {Tab} from './navigation';

const tabs:{id:Tab;title:string;icon:IconName}[]=[{id:'home',title:'홈',icon:'home'},{id:'foods',title:'식품 분류',icon:'search'},{id:'fridge',title:'냉장고',icon:'fridge'},{id:'favorites',title:'즐겨찾기',icon:'heart'}];
const recommendButtonStyle={borderRadius:999,'--button-background-color':'var(--mint)','--button-color':'var(--mint-ink)'};
export function App(){
  const {client,catalog,personal,menuData,records,menuError,menuLoading,reloadMenus}=useCatalog();
  const navigation=useNavigation(),{route}=navigation;
  const [mode,setMode]=useState<FilterMode>('none'),[selected,setSelected]=useState<string[]>([]);
  const foods=useMemo(()=>new Map<string,NamedFood>([...menuFoods,...records].map(food=>[food.id,food])),[records]);
  const ready=personal.status==='ready',state=personal.state;
  const menu=menuData.menus.find(item=>item.id===route.menuId);
  const savedMenus=menuData.menus.filter(item=>state.savedMenus.includes(item.id));
  const missingSaved=state.savedMenus.filter(id=>!menuData.menus.some(item=>item.id===id));
  useEffect(()=>{if(route.tab==='foods'&&route.query!==undefined)client.setQuery(route.query);},[route.query,route.tab,client]);
  useEffect(()=>{document.querySelector<HTMLHeadingElement>('h1')?.focus({preventScroll:true});},[route.tab,route.menuId]);
  const toggleSaved=(id:string)=>personalStore.toggle('savedMenus',id);
  return <>
    <a href="#main" className="skip-link">본문으로 바로가기</a>
    <main id="main" data-tab={route.menuId?undefined:route.tab} className={route.menuId?'app-content detail-content':route.tab==='home'?'app-content home-content':route.tab==='foods'?'app-content food-content':'app-content'}>
      {personal.status==='loading'&&<p className="connection-status" role="status">저장한 목록을 확인하고 있어요…</p>}
      {personal.status==='error'&&<Notice onRetry={()=>void personalStore.connect()}>내 목록을 연결하지 못했어요. 메뉴와 식품 정보는 계속 볼 수 있어요.</Notice>}
      {personal.saveError&&<Notice onRetry={()=>void personalStore.retrySave()}>변경한 목록을 저장하지 못했어요. 앱을 닫기 전에 다시 시도해 주세요.</Notice>}
      {navigation.error&&<Notice>{navigation.error}</Notice>}
      {import.meta.env.DEV&&route.menuId&&<button className="preview-back" onClick={navigation.back}>‹ 목록으로</button>}
      {route.menuId?(menu?<Recipe menu={menu} foods={foods} fridge={state.fridge} saved={state.savedMenus.includes(menu.id)} disabled={!ready} onSave={()=>toggleSaved(menu.id)}/>:menuLoading?<p className="connection-status" role="status">메뉴를 불러오고 있어요…</p>:<Empty title="메뉴를 찾지 못했어요" action="메뉴 다시 불러오기" onAction={reloadMenus}>잠시 후 다시 불러오거나 상단 뒤로가기를 눌러 주세요.</Empty>):<>
        {route.tab==='home'&&<>
          {menuError&&<Notice onRetry={reloadMenus}>{menuError}</Notice>}
          <Home menus={menuData.menus} foods={foods} fridge={state.fridge} favorites={state.favorites} savedMenus={state.savedMenus} disabled={!ready} mode={mode} selected={selected} onMode={setMode} onSelect={id=>setSelected(previous=>previous.includes(id)?previous.filter(item=>item!==id):[...previous,id])} onFoodSearch={()=>navigation.selectTab('foods')} onOpen={navigation.openMenu} onSave={toggleSaved}/>
        </>}
        {route.tab==='foods'&&<FoodPage client={client} snapshot={catalog} fallback={[...foods.values()]} fridge={state.fridge} favorites={state.favorites} disabled={!ready} onFridge={id=>personalStore.toggle('fridge',id)} onFavorite={id=>personalStore.toggle('favorites',id)}/>}
        {route.tab==='fridge'&&<>
          <PageTitle title="냉장고 속 재료" description={ready?`보유한 재료 ${state.fridge.length}개로 메뉴를 찾아보세요.`:'저장한 재료를 확인해 보세요.'}/>
          {ready?(state.fridge.length?<><SelectedFoods ids={state.fridge} foods={foods} disabled={!ready} label="냉장고" onRemove={id=>personalStore.toggle('fridge',id)}/><div className="selection-cta"><Button className="recommend-button" style={recommendButtonStyle} display="full" size="large" onClick={()=>{setMode('fridge');navigation.selectTab('home');}}>이 재료로 메뉴 추천받기</Button></div></>:<Empty title="냉장고에 재료를 담아보세요" onAction={()=>navigation.selectTab('foods')}>식품 분류에서 보유한 재료를 추가할 수 있어요.</Empty>):<p className="muted">내 목록을 연결하면 보유한 재료를 볼 수 있어요.</p>}
        </>}
        {route.tab==='favorites'&&<>
          <PageTitle title="좋아하는 재료" description={ready?`좋아하는 재료 ${state.favorites.length}개 · 저장한 메뉴 ${state.savedMenus.length}개`:'마음에 드는 재료와 메뉴를 모아보세요.'}/>
          {ready?<>{!!state.favorites.length&&<section className="favorite-section favorite-ingredients" aria-label="좋아하는 재료 목록"><SelectedFoods ids={state.favorites} foods={foods} disabled={!ready} label="좋아하는 재료" onRemove={id=>personalStore.toggle('favorites',id)}/><Button className="recommend-button" style={recommendButtonStyle} display="full" size="large" onClick={()=>{setMode('favorites');navigation.selectTab('home');}}>좋아하는 재료로 메뉴 보기</Button></section>}
            {!!savedMenus.length&&<section className="favorite-section"><h2>저장한 메뉴</h2><div className="menu-grid">{savedMenus.map(menu=><MenuCard key={menu.id} menu={menu} foods={foods} saved disabled={!ready} onOpen={()=>navigation.openMenu(menu.id)} onSave={()=>toggleSaved(menu.id)}/>)}</div></section>}
            {!!missingSaved.length&&!menuLoading&&<section className="favorite-section"><h2>불러오지 못한 메뉴</h2><p className="muted">다시 연결하거나 저장을 해제할 수 있어요.</p><ul className="selected-foods">{missingSaved.map((id,index)=><li key={id}><span className="muted">메뉴 정보를 불러오지 못했어요.</span><button className="remove-button" aria-label={`불러오지 못한 저장 메뉴 ${index+1} 삭제`} onClick={()=>toggleSaved(id)}><Icon name="close"/></button></li>)}</ul><Button variant="weak" size="medium" color="dark" onClick={reloadMenus}>메뉴 다시 불러오기</Button></section>}
            {!state.favorites.length&&!state.savedMenus.length&&<Empty title="마음에 드는 메뉴를 담아보세요" action="메뉴 살펴보기" onAction={()=>navigation.selectTab('home')}>좋아요한 재료와 저장한 메뉴를 이곳에서 볼 수 있어요.</Empty>}
            {menuError&&<Notice onRetry={reloadMenus}>일부 저장 메뉴를 불러오지 못했을 수 있어요. 다시 연결해 주세요.</Notice>}
          </>:<p className="muted">내 목록을 연결하면 즐겨찾기를 볼 수 있어요.</p>}
        </>}
      </>}
      <footer className="app-footer"><p>섭취량과 개인 반응에 따라 다를 수 있어요.<br/>식사 선택을 돕는 참고 정보이며, 개인별 적합성을 보장하지 않아요.</p></footer>
    </main>
    {!route.menuId&&<nav className="floating-tabs" aria-label="주요 메뉴">{tabs.map(tab=><button key={tab.id} className={route.tab===tab.id?'is-active':''} aria-current={route.tab===tab.id?'page':undefined} onClick={()=>navigation.selectTab(tab.id)}><span className="tab-icon"><Icon name={tab.icon}/></span><span>{tab.title}</span></button>)}</nav>}
  </>;
}
