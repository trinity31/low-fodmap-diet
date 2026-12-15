import {parseFood} from '../../lib/food-client';
import type {FoodRecord} from '../../lib/food-types';

export type PersonalState={version:1;fridge:string[];favorites:string[];savedMenus:string[]};
export type PersonalSnapshot={state:PersonalState;metadata:FoodRecord[];status:'loading'|'ready'|'error';saveError:boolean};
export type AsyncStorage={getItem:(key:string)=>Promise<string|null>;setItem:(key:string,value:string)=>Promise<void>};
type Identity=()=>Promise<{type:string;hash:string}>;
const empty=():PersonalState=>({version:1,fridge:[],favorites:[],savedMenus:[]});
const validId=(id:unknown):id is string=>typeof id==='string'&&!!id&&id.length<=80&&!/[\u0000-\u001f\u007f]/u.test(id);
function restore(raw:string|null):PersonalState{
  if(raw===null)return empty();
  const data=JSON.parse(raw);
  if(!data||data.version!==1||!['fridge','favorites','savedMenus'].every(key=>Array.isArray(data[key])&&data[key].length<=5000))throw new Error('invalid_storage');
  return {version:1,fridge:[...new Set<string>(data.fridge.filter(validId))],favorites:[...new Set<string>(data.favorites.filter(validId))],savedMenus:[...new Set<string>(data.savedMenus.filter(validId))]};
}
function metadata(raw:string|null):FoodRecord[]{
  try{const data=JSON.parse(raw??'[]');if(!Array.isArray(data)||data.length>5000)return [];return data.flatMap(item=>{try{return [parseFood(item)];}catch{return [];}});}catch{return [];}
}

export class PersonalStore{
  private snapshot:PersonalSnapshot={state:empty(),metadata:[],status:'loading',saveError:false};
  private listeners=new Set<()=>void>();
  private generation=0;
  private key='';
  private cacheKey='';
  private writes=Promise.resolve();
  private session?:{key:string;state:PersonalState;metadata:FoodRecord[]};
  private failedWrites=new Set<string>();
  constructor(private storage:AsyncStorage,private identity:Identity){}
  getSnapshot=()=>this.snapshot;
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return ()=>{this.listeners.delete(listener);};};
  private update(patch:Partial<PersonalSnapshot>){
    this.snapshot={...this.snapshot,...patch};
    if(this.key&&this.snapshot.status==='ready')this.session={key:this.key,state:this.snapshot.state,metadata:this.snapshot.metadata};
    this.listeners.forEach(listener=>listener());
  }
  async connect(){
    const generation=++this.generation;this.key='';this.cacheKey='';
    this.update({state:empty(),metadata:[],status:'loading',saveError:false});
    try{
      await this.writes;const user=await this.identity();
      if(user.type!=='HASH'||typeof user.hash!=='string'||!user.hash||user.hash.length>256)throw new Error('invalid_identity');
      const namespace=encodeURIComponent(user.hash),key=`lowfodmap-state:v1:${namespace}`,cacheKey=`lowfodmap-food-metadata:v1:${namespace}`;
      if(generation!==this.generation)return;
      // Recheck account ownership on resume without discarding an unsaved local change.
      if(this.session?.key===key){
        this.key=key;this.cacheKey=cacheKey;
        this.update({state:this.session.state,metadata:this.session.metadata,status:'ready',saveError:this.failedWrites.has(key)});
        return;
      }
      const [raw,cached]=await Promise.all([this.storage.getItem(key),this.storage.getItem(cacheKey).catch(()=>null)]);
      const state=restore(raw);
      if(generation!==this.generation)return;
      this.key=key;this.cacheKey=cacheKey;this.update({state,metadata:metadata(cached),status:'ready'});
    }catch{if(generation===this.generation)this.update({status:'error'});}
  }
  toggle(field:'fridge'|'favorites'|'savedMenus',id:string){
    if(this.snapshot.status!=='ready'||!validId(id))return;
    const list=this.snapshot.state[field];if(!list.includes(id)&&list.length>=5000)return;
    this.update({state:{...this.snapshot.state,[field]:list.includes(id)?list.filter(item=>item!==id):[...list,id]}});this.save();
  }
  private save(){
    if(this.snapshot.status!=='ready'||!this.key)return;
    const key=this.key,value=JSON.stringify(this.snapshot.state),generation=this.generation;
    this.writes=this.writes.then(async()=>{
      try{await this.storage.setItem(key,value);this.failedWrites.delete(key);if(generation===this.generation)this.update({saveError:false});}
      catch{this.failedWrites.add(key);if(generation===this.generation)this.update({saveError:true});}
    });
  }
  remember(records:FoodRecord[]){
    if(this.snapshot.status!=='ready')return;
    const selected=new Set([...this.snapshot.state.fridge,...this.snapshot.state.favorites]);
    const items=[...new Map([...this.snapshot.metadata,...records].map(food=>[food.id,food])).values()].filter(food=>selected.has(food.id));
    const value=JSON.stringify(items);if(value===JSON.stringify(this.snapshot.metadata))return;
    const key=this.cacheKey;this.update({metadata:items});
    this.writes=this.writes.then(()=>this.storage.setItem(key,value).catch(()=>{}));
  }
  flush(){return this.writes;}
  retrySave(){this.save();return this.flush();}
}
