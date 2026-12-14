import test from 'node:test';
import assert from 'node:assert/strict';
import * as client from '../lib/food-client.ts';
const food = { id:'rice', name:'쌀', category:'곡류', fodmap:'저포드맵', serving:'100g', note:'', aliases:[' 백미 '], sourceUrls:['https://www.monashfodmap.com/'], checkedAt:'2026-12-13', evidence:'secondary', origin:'seed' };
const result = (items, total = items.length, offset = 0) => ({ items,total,offset,limit:1000,researchAvailable:true });
const reply = (body, status=200) => new Response(JSON.stringify(body), {status});
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise,resolve}; };
test('typing is GET-only, aliases normalize, filtering preserves canonical records, pagination uses actual total', async () => {
 const calls=[];
 const c=new client.FoodCatalogClient(async (url, init) => { calls.push([url,init?.method ?? 'GET']); return reply(url.includes('offset=1000') ? result([{...food,id:'other',name:'다른 쌀'}],1001,1000) : url.includes('q=') && !url.includes('q=&') ? result([]) : result(Array.from({length:1000}, (_,i)=>({...food,id:`food-${i}`})),1001)); });
 await c.search('');
 assert.equal(c.snapshot.total,1001); assert.equal(c.snapshot.items.length,1000);
 await c.loadMore(); assert.equal(c.snapshot.items.length,1001);
 c.setQuery('없는 식품'); assert.equal(calls.length,2);
 await c.search('없는 식품'); assert.equal(c.snapshot.items.length,0); assert.equal(c.snapshot.records.length,1001);
 assert.ok(calls.every(([,method])=>method==='GET'));
 assert.equal(client.hasExactFood([food],'  백미  '),true);
 assert.equal(client.hasExactFood([food],'쌀가루'),false);
});
test('explicit addition request posts once without inserting an unapproved food', async () => {
 const gate=deferred(), calls=[];
 const c=new client.FoodCatalogClient(async (url,init)=>{calls.push([url,init]);return init?.method==='POST'?gate.promise:reply(result([]));});
 await c.search('새 식재료'); const first=c.requestAddition(), second=c.requestAddition();
 assert.equal(calls.filter(([,init])=>init?.method==='POST').length,1);
 assert.equal(calls.at(-1)[0],'/api/food-requests');
 gate.resolve(reply({accepted:true,id:'request-id'},202));await Promise.all([first,second]);
 assert.equal(c.snapshot.items.length,0);assert.equal(c.snapshot.records.length,0);assert.match(c.snapshot.notice,/접수/);
});
test('late search and request completion never replace a newer search or publish draft data',async()=>{
 const old=deferred(),addition=deferred();
 const c=new client.FoodCatalogClient(async(url,init)=>init?.method==='POST'?addition.promise:url.includes('q=old')?old.promise:reply(result([])));
 const stale=c.search('old');await c.search('새 재료');old.resolve(reply(result([food])));await stale;
 assert.equal(c.snapshot.query,'새 재료');assert.equal(c.snapshot.items.length,0);
 const pending=c.requestAddition();await c.search('다른 재료');addition.resolve(reply({accepted:true,id:'one'},202));await pending;
 assert.equal(c.snapshot.query,'다른 재료');assert.equal(c.snapshot.notice,'');assert.equal(c.snapshot.requesting,false);
});
test('cached names restore independently of selection IDs and invalid metadata never enters state', () => {
 const c=new client.FoodCatalogClient();
 c.restore([food, { ...food,id:'bad',name:{} }, { ...food,id:'unsafe',sourceUrls:['http://example.com'] }]);
 assert.deepEqual(c.snapshot.records,[food]);
 assert.deepEqual(c.snapshot.items,[]);
 assert.equal(c.snapshot.status,'loading');
 c.restore({ food }); assert.deepEqual(c.snapshot.records,[food]);
});
test('request failure can retry; existing results and failed DB searches cannot submit',async()=>{
 let posts=0;
 const c=new client.FoodCatalogClient(async(_url,init)=>init?.method==='POST'?(++posts===1?reply({error:'down',message:'다시 시도'},503):reply({accepted:true,id:'one'},202)):reply(result([])));
 await c.search('새 재료');await c.requestAddition();assert.match(c.snapshot.error,/다시/);await c.requestAddition();assert.equal(posts,2);
 const existing=new client.FoodCatalogClient(async()=>reply(result([food])));await existing.search('쌀');await existing.requestAddition();assert.equal(existing.snapshot.notice,'');
 const broken=new client.FoodCatalogClient(async()=>reply({items:[{name:{}}]}));await broken.search('새 재료');await broken.requestAddition();assert.equal(broken.snapshot.status,'error');
});
