import {useEffect,useMemo,useState,useSyncExternalStore} from 'react';
import {FoodCatalogClient} from '../../lib/food-client';
import {menus as baseMenus} from '../../lib/catalog';
import type {FoodRecord} from '../../lib/food-types';
import {createPublicTransport,loadMenus} from './api';
import {configurePlatform,personalStore} from './platform';

const transport=createPublicTransport(fetch,import.meta.env.DEV);
export function useCatalog(){
  const [client]=useState(()=>new FoodCatalogClient(transport));
  const catalog=useSyncExternalStore(client.subscribe,client.getSnapshot,client.getSnapshot);
  const personal=useSyncExternalStore(personalStore.subscribe,personalStore.getSnapshot,personalStore.getSnapshot);
  const [menuData,setMenuData]=useState({menus:baseMenus,foods:[] as FoodRecord[]});
  const [menuError,setMenuError]=useState(''),[menuLoading,setMenuLoading]=useState(true),[revision,setRevision]=useState(0);
  useEffect(()=>{
    void personalStore.connect();
    const stop=configurePlatform(bottom=>document.documentElement.style.setProperty('--safe-bottom',`${Math.max(0,Math.min(bottom,100))}px`));
    const resume=()=>{if(document.visibilityState==='visible')void personalStore.connect();};
    document.addEventListener('visibilitychange',resume);
    return ()=>{stop();document.removeEventListener('visibilitychange',resume);};
  },[]);
  useEffect(()=>{
    const timer=setTimeout(()=>void client.search(),catalog.query?250:0);
    return ()=>clearTimeout(timer);
  },[client,catalog.query]);
  useEffect(()=>()=>client.dispose(),[client]);
  useEffect(()=>{
    const controller=new AbortController();setMenuLoading(true);
    void loadMenus(transport,controller.signal).then(data=>{if(!controller.signal.aborted){setMenuData(data);setMenuError('');}}).catch(()=>{if(!controller.signal.aborted)setMenuError('새로 등록된 메뉴를 불러오지 못했어요. 기존 메뉴를 표시해요.');}).finally(()=>{if(!controller.signal.aborted)setMenuLoading(false);});
    return ()=>controller.abort();
  },[revision]);
  useEffect(()=>{personalStore.remember(catalog.records);},[catalog.records,personal.state.fridge,personal.state.favorites,personal.status]);
  const records=useMemo(()=>[...new Map([...personal.metadata,...menuData.foods,...catalog.records].map(food=>[food.id,food])).values()],[personal.metadata,menuData.foods,catalog.records]);
  return {client,catalog,personal,menuData,records,menuError,menuLoading,reloadMenus:()=>setRevision(value=>value+1)};
}
