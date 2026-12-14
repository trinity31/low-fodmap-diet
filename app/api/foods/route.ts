import {handleFoodRequest} from '../../../lib/server/food-runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request):Promise<Response> {return handleFoodRequest('GET',request);}
