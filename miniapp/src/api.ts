import {menus as baseMenus} from '../../lib/catalog';
import {parsePublishedMenus} from '../../lib/menu-client';
import {isMenuImageSrc,RECIPE_PLACEHOLDER} from '../../lib/recipe-validation';

export const API_ORIGIN='https://low-fodmap-diet.vercel.app';
const paths=new Map([['/api/foods','GET'],['/api/menus','GET'],['/api/food-requests','POST']]);
const staticImages=new Set([...baseMenus.map(menu=>menu.imageSrc),RECIPE_PLACEHOLDER]);

export function createPublicTransport(transport:typeof fetch=fetch,development=false):typeof fetch{
  return async(input,init={})=>{
    if(typeof input!=='string'||!input.startsWith('/api/'))throw new Error('허용되지 않은 API 주소예요.');
    const url=new URL(input,API_ORIGIN),headers=new Headers(init.headers);
    if(url.origin!==API_ORIGIN||paths.get(url.pathname)!==(init.method??'GET').toUpperCase()||[...headers.keys()].some(name=>name!=='content-type'))throw new Error('허용되지 않은 API 요청이에요.');
    const controller=new AbortController();let timedOut=false;
    const abort=()=>controller.abort();
    if(init.signal?.aborted)abort();else init.signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(()=>{timedOut=true;abort();},15000);
    try{
      const response=await transport(development?url.pathname+url.search:url.href,{...init,headers,credentials:'omit',mode:'cors',signal:controller.signal});
      if(!response.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new Error('invalid_response');
      return response;
    }
    catch{throw new Error(timedOut?'연결 시간이 길어지고 있어요. 다시 시도해 주세요.':'서버에 연결하지 못했어요. 다시 시도해 주세요.');}
    finally{clearTimeout(timer);init.signal?.removeEventListener('abort',abort);}
  };
}
export function imageUrl(path:string):string{
  if(!staticImages.has(path)&&!isMenuImageSrc(path))throw new Error('이미지 주소를 확인할 수 없어요.');
  return API_ORIGIN+path;
}
export async function loadMenus(transport:typeof fetch,signal?:AbortSignal){
  const response=await transport('/api/menus',{signal,cache:'no-store'});
  if(!response.ok)throw new Error('등록 메뉴를 불러오지 못했어요. 다시 시도해 주세요.');
  const data=parsePublishedMenus(await response.json());
  if(data.items.some(menu=>baseMenus.some(original=>original.id===menu.id)))throw new Error('메뉴 정보가 중복되어 있어요.');
  return {menus:[...baseMenus,...data.items],foods:data.foods};
}
