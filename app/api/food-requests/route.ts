import {handleAdminRequest} from '../../../lib/server/food-runtime';
export const runtime='nodejs';
export const POST=(request:Request)=>handleAdminRequest('requestsPOST',request);
