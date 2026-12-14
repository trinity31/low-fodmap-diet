'use client';
import {useEffect,useMemo,useState} from 'react';
import type {Menu} from '../lib/types';
import type {FoodRecord} from '../lib/food-types';
import {parsePublishedMenus} from '../lib/menu-client';

export function useMenuCatalog(base:Menu[]){
 const [published,setPublished]=useState<Menu[]>([]),[foods,setFoods]=useState<FoodRecord[]>([]),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  void (async()=>{
   try{
    const r=await fetch('/api/menus',{cache:'no-store',signal:controller.signal});if(!r.ok)throw new Error('등록 메뉴를 불러오지 못했습니다.');
    const data=parsePublishedMenus(await r.json());
    if(data.items.some(item=>base.some(original=>original.id===item.id)))throw new Error('등록 메뉴 ID가 중복되었습니다.');
    if(!controller.signal.aborted){setPublished(data.items);setFoods(data.foods);setError('');}
   }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'등록 메뉴를 불러오지 못했습니다.');}
  })();
  return ()=>controller.abort();
 },[base,revision]);
 return {menus:useMemo(()=>[...base,...published],[base,published]),foods,error,reload:()=>setRevision(value=>value+1)};
}
