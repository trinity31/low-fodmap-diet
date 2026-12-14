import {FoodRepository,normalizeQuery} from './food-repository';
const errors={invalid_request:[400,'입력 형식을 확인해 주세요.'],forbidden:[403,'웹 조사는 관리자 페이지에서만 실행할 수 있습니다.'],configuration_required:[503,'데이터베이스 설정이 필요합니다.']} as const;
export type ErrorCode=keyof typeof errors;
export function errorResponse(code:ErrorCode):Response{const [status,message]=errors[code];return Response.json({error:code,message},{status,headers:{'Cache-Control':'no-store'}});}
function integer(value:string|null,fallback:number,max:number){
 if(value===null)return fallback;
 if(!/^\d+$/.test(value))throw new Error('invalid_request');const n=Number(value);if(!Number.isSafeInteger(n)||n>max)throw new Error('invalid_request');return n;
}
export function createFoodHandlers({repository}:{repository:FoodRepository}){
 return {
  async GET(request:Request):Promise<Response>{
   try{
    const url=new URL(request.url),limit=integer(url.searchParams.get('limit'),50,1000),offset=integer(url.searchParams.get('offset'),0,1000000);
    if(!limit)throw new Error('invalid_request');const q=url.searchParams.get('q')??'';if(q.trim())normalizeQuery(q);
    return Response.json({...await repository.list(q,limit,offset),researchAvailable:false},{headers:{'Cache-Control':'no-store'}});
   }catch(error){return errorResponse(error instanceof Error&&['invalid_request','invalid_query'].includes(error.message)?'invalid_request':'configuration_required');}
  },
  async POST(_request:Request):Promise<Response>{return errorResponse('forbidden');},
 };
}
