import {handleAdminRequest} from '../../../../lib/server/food-runtime';
export const runtime='nodejs';
export const maxDuration=300;
export const dynamic='force-dynamic';
export const GET=(request:Request)=>handleAdminRequest('requestsGET',request);
export const POST=(request:Request)=>handleAdminRequest('actionPOST',request);
