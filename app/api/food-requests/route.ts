import {handlePublicRequest,handlePublicOptions} from '../../../lib/server/food-runtime';
export const runtime='nodejs';
export const POST=(request:Request)=>handlePublicRequest('requestsPOST',request);
export const OPTIONS=(request:Request)=>handlePublicOptions('POST',request);
