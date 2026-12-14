import {handleAdminRequest} from '../../../../lib/server/food-runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>handleAdminRequest('sessionGET',request);
export const POST=(request:Request)=>handleAdminRequest('sessionPOST',request);
export const DELETE=(request:Request)=>handleAdminRequest('sessionDELETE',request);
