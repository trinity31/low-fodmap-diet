import {handleAdminRequest} from '../../../../../lib/server/food-runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>handleAdminRequest('imagePreviewGET',request);
