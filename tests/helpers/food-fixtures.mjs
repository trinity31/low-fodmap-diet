// Explicitly SYNTHETIC Responses payload. Never live provider evidence.
export const source='https://www.monashfodmap.com/blog/testing-food/';
export const answer=(overrides={})=>({name:'테스트 식품',category:'기타',fodmap:'저포드맵',serving:'자료의 1회 제공량',note:'합성 테스트 자료',aliases:['새 음식 합성'],sourceUrls:[source],evidence:'primary',portionVerified:true,...overrides});
export const envelope=(data=answer())=>({status:'completed',output:[{type:'web_search_call',status:'completed',action:{type:'search',sources:[{type:'url',url:source}]}},{type:'message',status:'completed',content:[{type:'output_text',text:JSON.stringify(data)}]}]});
export const env={OPENAI_API_KEY:'synthetic-not-a-key',OPENAI_MODEL:'synthetic-test-model',FOOD_RESEARCH_RATE_SECRET:'synthetic-secret-never-real-key-123456',APP_ORIGIN:'http://localhost:3000',FOOD_LOCAL_DB_PATH:'injected-test-only'};
export const seed={id:'legacy-1',name:'사과',category:'과일',fodmap:'고포드맵',serving:'',note:'기존 분류',aliases:['apple'],sourceUrls:[],checkedAt:'2026-12-13',evidence:'limited',origin:'seed'};
export function post(query,headers={}) {return new Request('http://localhost:3000/api/foods/research',{method:'POST',headers:{origin:'http://localhost:3000','content-type':'application/json',...headers},body:JSON.stringify({query})});}
