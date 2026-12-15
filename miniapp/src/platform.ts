import {Device,Environment,NavigationBar,SafeArea,Screen,Storage,User,graniteEvent} from '@apps-in-toss/web-framework';
import {safeSourceUrl} from '../../lib/food-client';
import {PersonalStore} from './personal-store';

export const personalStore=new PersonalStore(Storage,()=>User.getAnonymousKey());
export function initialURL():string{
  try{return Environment.initialURL||window.location.href;}catch{return window.location.href;}
}
export const subscribeBack=(onEvent:()=>void)=>graniteEvent.addEventListener('backEvent',{onEvent});
export async function closeMiniapp(){await personalStore.flush();await Screen.close();}
export async function openSource(url:string){if(!safeSourceUrl(url))throw new Error('invalid_source');await Device.openURL(url);}
export function configurePlatform(onInsets:(bottom:number)=>void){
  void NavigationBar.setOptions({withBackButton:true,withHomeButton:false,withTitle:true,theme:'light'}).catch(()=>{});
  try{onInsets(SafeArea.get().bottom);return SafeArea.subscribe({onEvent:insets=>onInsets(insets.bottom)});}catch{return ()=>{};}
}
