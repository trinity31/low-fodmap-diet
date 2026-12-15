export type Tab='home'|'foods'|'fridge'|'favorites';
export type Route={tab:Tab;menuId?:string;query?:string};
export type RouteState={app:'low-fodmap-diet';depth:number;route:Route};
const tabs=new Set(['home','foods','fridge','favorites']);
export function parseRoute(value:string):Route{
  try{
    const url=new URL(value),parts=url.pathname.split('/').filter(Boolean);
    if(parts[0]==='menu'&&parts.length===2){const id=decodeURIComponent(parts[1]);if(id.length<=80&&!/[\u0000-\u001f\u007f]/u.test(id))return {tab:'home',menuId:id};}
    if(parts.length===1&&tabs.has(parts[0]))return {tab:parts[0] as Tab,...(parts[0]==='foods'&&url.searchParams.has('q')?{query:url.searchParams.get('q')!.slice(0,80)}:{})};
  }catch{/* Invalid external links open the home screen. */}
  return {tab:'home'};
}
export function routePath(route:Route):string{
  if(route.menuId)return `/menu/${encodeURIComponent(route.menuId)}`;
  return `${route.tab==='home'?'/':`/${route.tab}`}${route.tab==='foods'&&route.query?`?${new URLSearchParams({q:route.query})}`:''}`;
}
export function initialRoute(sdkURL:string,browserURL:string):Route{
  const sdk=parseRoute(sdkURL);
  return sdk.tab!=='home'||sdk.menuId?sdk:parseRoute(browserURL);
}
export function isRouteState(value:unknown):value is RouteState{
  if(!value||typeof value!=='object')return false;
  const state=value as Partial<RouteState>;
  return state.app==='low-fodmap-diet'&&Number.isSafeInteger(state.depth)&&state.depth! >= 0&&!!state.route&&tabs.has(state.route.tab)&&
    (state.route.menuId===undefined||typeof state.route.menuId==='string'&&state.route.menuId.length<=80)&&
    (state.route.query===undefined||typeof state.route.query==='string'&&state.route.query.length<=80);
}

export function backAction(route:Route,state:unknown):'history'|'parent'|'home'|'close'{
  if(route.menuId)return isRouteState(state)&&state.depth>0?'history':'parent';
  return route.tab==='home'?'close':'home';
}
