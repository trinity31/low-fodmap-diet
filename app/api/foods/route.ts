import {handlePublicRequest,handlePublicOptions} from '../../../lib/server/food-runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>handlePublicRequest('foodsGET',request);
export const OPTIONS=(request:Request)=>handlePublicOptions('GET',request);
