import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {closeMiniapp,initialURL,subscribeBack} from './platform';
import {isRouteState,initialRoute,routePath,backAction,type Route,type RouteState,type Tab} from './navigation';

export function useNavigation(){
  const [route,setRoute]=useState<Route>({tab:'home'}),[error,setError]=useState('');
  const positions=useRef(new Map<string,number>()),current=useRef(route);
  current.current=route;
  const apply=useCallback((next:Route,replace=false)=>{
    positions.current.set(routePath(current.current),window.scrollY);
    const depth=isRouteState(history.state)?history.state.depth:0;
    const state:RouteState={app:'low-fodmap-diet',depth:replace?depth:depth+1,route:next};
    history[replace?'replaceState':'pushState'](state,'',routePath(next));
    setRoute(next);
  },[]);
  const back=useCallback(()=>{
    const action=backAction(current.current,history.state);
    if(action==='history')history.back();
    else if(action==='parent')apply({tab:current.current.tab},true);
    else if(action==='home')apply({tab:'home'},true);
    else void closeMiniapp().catch(()=>setError('화면을 닫지 못했어요. 상단 닫기 버튼을 이용해 주세요.'));
  },[apply]);
  useEffect(()=>{
    const previous=history.scrollRestoration;history.scrollRestoration='manual';
    if(isRouteState(history.state))setRoute(history.state.route);
    else{
      const first=initialRoute(initialURL(),window.location.href);
      history.replaceState({app:'low-fodmap-diet',depth:0,route:{tab:'home'}} satisfies RouteState,'','/');
      if(first.tab!=='home'||first.menuId)apply(first);
    }
    const pop=()=>{positions.current.set(routePath(current.current),window.scrollY);setRoute(isRouteState(history.state)?history.state.route:{tab:'home'});};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&current.current.menuId)back();};
    window.addEventListener('popstate',pop);window.addEventListener('keydown',escape);
    let stopBack=()=>{};
    try{stopBack=subscribeBack(back);}catch{/* The browser preview can run before its SDK bridge is ready. */}
    return ()=>{history.scrollRestoration=previous;window.removeEventListener('popstate',pop);window.removeEventListener('keydown',escape);stopBack();};
  },[apply,back]);
  useLayoutEffect(()=>{window.scrollTo({top:positions.current.get(routePath(route))??0,behavior:'instant'});},[route]);
  return {route,error,back,selectTab:(tab:Tab)=>apply({tab},true),openMenu:(id:string)=>apply({tab:route.tab,menuId:id})};
}
