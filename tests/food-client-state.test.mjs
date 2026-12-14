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
test('only explicit research posts once; saved result is reusable and exact search is free', async () => {
 const gate=deferred(); const calls=[];
 const c=new client.FoodCatalogClient(async (url,init) => { calls.push([url,init]); return init?.method==='POST' ? gate.promise : reply(result([])); });
 await c.search('새 식품');
 const first=c.research(); const second=c.research();
 assert.equal(calls.filter(([,i])=>i?.method==='POST').length,1);
 assert.deepEqual(JSON.parse(calls.at(-1)[1].body),{query:'새 식품'});
 gate.resolve(reply({food:{...food,id:'new',name:'새 식품',origin:'web'},source:'web',created:true}));
 await Promise.all([first,second]);
 assert.equal(c.snapshot.items[0].id,'new'); assert.equal(c.snapshot.records[0].id,'new');
 assert.equal(c.snapshot.nextOffset,1, 'fully loaded research result must not expose redundant load-more');
 await c.research(); assert.equal(calls.length,2);
});
test('late GET and research do not replace changed query; successful research still enters canonical cache', async () => {
 const old=deferred(), web=deferred();
 const c=new client.FoodCatalogClient(async (url,init) => init?.method==='POST' ? web.promise : url.includes('q=old') ? old.promise : reply(result([])));
 const pending=c.search('old'); await c.search('new'); old.resolve(reply(result([food]))); await pending;
 assert.equal(c.snapshot.query,'new'); assert.equal(c.snapshot.items.length,0);
 const research=c.research(); c.setQuery('changed'); await c.search('changed');
 web.resolve(reply({food:{...food,id:'new',name:'new'},source:'web',created:true})); await research;
 assert.equal(c.snapshot.query,'changed'); assert.equal(c.snapshot.items.length,0); assert.equal(c.snapshot.records[0].id,'new');
});
test('returning to a Korean query during research displays the saved food without another POST', async () => {
 const web=deferred(); const saved={...food,id:'new',name:'새 식재료',aliases:[],origin:'web'};
 let stored=false,posts=0;
 const c=new client.FoodCatalogClient(async (url,init) => {
  if(init?.method==='POST') { posts++; return web.promise; }
  const query=new URL(url,'http://localhost').searchParams.get('q');
  return reply(result(stored && query===saved.name ? [saved] : []));
 });
 await c.search(saved.name); const pending=c.research();
 await c.search('다른 식재료'); await c.search(saved.name);
 stored=true; web.resolve(reply({food:saved,source:'web',created:true})); await pending;
 assert.equal(c.snapshot.query,saved.name);
 assert.deepEqual(c.snapshot.items,[saved]); assert.equal(c.snapshot.total,1);
 assert.equal(c.snapshot.status,'ready'); assert.equal(c.snapshot.researching,false);
 assert.equal(posts,1);
});
test('cached names restore independently of selection IDs and invalid metadata never enters state', () => {
 const c=new client.FoodCatalogClient();
 c.restore([food, { ...food,id:'bad',name:{} }, { ...food,id:'unsafe',sourceUrls:['http://example.com'] }]);
 assert.deepEqual(c.snapshot.records,[food]);
 assert.deepEqual(c.snapshot.items,[]);
 assert.equal(c.snapshot.status,'loading');
 c.restore({ food }); assert.deepEqual(c.snapshot.records,[food]);
});
test('failed explicit research can retry and malformed error objects never become React content', async () => {
 let attempts=0;
 const c=new client.FoodCatalogClient(async (_url,init) => {
  if(init?.method!=='POST') return reply(result([]));
  attempts++;
  return attempts===1 ? reply({error:'unavailable',message:{unexpected:true}},503) : reply({food,source:'database',created:false});
 });
 await c.search('쌀'); await c.research();
 assert.equal(c.snapshot.researching,false); assert.equal(c.snapshot.records.length,0); assert.equal(typeof c.snapshot.error,'string');
 await c.research(); assert.equal(attempts,2); assert.equal(c.snapshot.items[0].id,'rice');
});
test('setup disabled and database errors never POST or claim live results; malformed responses fail closed', async () => {
 let posts=0;
 const c=new client.FoodCatalogClient(async (_url,init) => {if(init?.method==='POST') posts++; return reply({...result([]),researchAvailable:false});});
 await c.search('x'); await c.research(); assert.equal(posts,0);
 const broken=new client.FoodCatalogClient(async () => reply({items:[{name:{}}]}));
 await broken.search('x'); await broken.research(); assert.equal(broken.snapshot.status,'error'); assert.match(broken.snapshot.error,/응답/);
});
