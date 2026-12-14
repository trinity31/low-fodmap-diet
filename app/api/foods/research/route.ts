import {handleFoodRequest} from '../../../../lib/server/food-runtime';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function POST(request:Request):Promise<Response> {return handleFoodRequest('POST',request);}
