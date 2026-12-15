import test from 'node:test';
import assert from 'node:assert/strict';
import {PersonalStore} from '../src/personal-store.ts';
const saved={version:1,fridge:['rice'],favorites:['egg'],savedMenus:['rice-egg-spinach-bowl']};
function fixture(read=async()=>JSON.stringify(saved)){
 const writes=[];const storage={getItem:key=>key.startsWith('lowfodmap-food-metadata:')?Promise.resolve(null):read(key),async setItem(key,value){writes.push({key,value:JSON.parse(value)});}};
 return {writes,storage,store:new PersonalStore(storage,async()=>({type:'HASH',hash:'synthetic-user-a'}))};
}
test('pending hydration never overwrites a saved selection with an empty state',async()=>{
 let release;const f=fixture(()=>new Promise(resolve=>release=resolve));const loading=f.store.connect();await new Promise(resolve=>setTimeout(resolve,0));
 f.store.toggle('fridge','carrot');assert.equal(f.writes.length,0);release(JSON.stringify(saved));await loading;
 assert.deepEqual(f.store.getSnapshot().state.fridge,['rice']);assert.equal(f.writes.length,0);
});
test('failed reads cannot clear storage and a retry restores the original selections',async()=>{
 let fail=true;const f=fixture(async()=>{if(fail)throw Error('synthetic storage failure');return JSON.stringify(saved);});
 await f.store.connect();assert.equal(f.store.getSnapshot().status,'error');f.store.toggle('fridge','carrot');assert.equal(f.writes.length,0);
 fail=false;await f.store.connect();assert.deepEqual(f.store.getSnapshot().state.fridge,['rice']);
});
test('rapid changes save in order and use the correct user namespace',async()=>{
 const f=fixture();await f.store.connect();f.store.toggle('fridge','carrot');f.store.toggle('fridge','rice');await f.store.flush();
 assert.deepEqual(f.store.getSnapshot().state.fridge,['carrot']);assert.deepEqual(f.writes.at(-1).value.fridge,['carrot']);assert.match(f.writes.at(-1).key,/synthetic-user-a/);
});
test('account changes clear visible state and cannot write the previous list into another account',async()=>{
 let identity='synthetic-user-a';const data=new Map(),storage={async getItem(key){return data.get(key)??null;},async setItem(key,value){data.set(key,value);}};
 const store=new PersonalStore(storage,async()=>({type:'HASH',hash:identity}));await store.connect();store.toggle('fridge','rice');await store.flush();identity='synthetic-user-b';const reconnect=store.connect();assert.deepEqual(store.getSnapshot().state.fridge,[]);await reconnect;assert.deepEqual(store.getSnapshot().state.fridge,[]);
 store.toggle('favorites','egg');await store.flush();identity='synthetic-user-a';await store.connect();assert.deepEqual(store.getSnapshot().state.fridge,['rice']);assert.deepEqual(store.getSnapshot().state.favorites,[]);
});
test('save failures keep the in-memory list and expose a retry',async()=>{
 let fail=true;const f=fixture();f.storage.setItem=async()=>{if(fail)throw Error('synthetic write failure');};await f.store.connect();f.store.toggle('fridge','carrot');await f.store.flush();assert.equal(f.store.getSnapshot().saveError,true);assert.deepEqual(f.store.getSnapshot().state.fridge,['rice','carrot']);
 fail=false;await f.store.retrySave();assert.equal(f.store.getSnapshot().saveError,false);
});
test('resuming the same account cannot replace unsaved changes with older disk data',async()=>{
 const f=fixture();f.storage.setItem=async()=>{throw Error('synthetic write failure');};await f.store.connect();
 f.store.toggle('fridge','carrot');await f.store.flush();await Promise.all([f.store.connect(),f.store.connect()]);
 assert.deepEqual(f.store.getSnapshot().state.fridge,['rice','carrot']);assert.equal(f.store.getSnapshot().saveError,true);
});
