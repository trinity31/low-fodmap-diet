import {Grade,Icon,type NamedFood} from './shared';

export function SelectedFoods({ids,foods,disabled,label,onRemove}:{ids:string[];foods:Map<string,NamedFood>;disabled:boolean;label:string;onRemove:(id:string)=>void}){
  return <ul className="selected-foods">{ids.map(id=>{const food=foods.get(id);return <li key={id}><div className="selected-food-copy"><span>{food?.name??'정보를 불러오지 못한 재료'}</span><Grade value={food?.fodmap}/></div><button className="remove-button" disabled={disabled} aria-label={`${food?.name??'저장된 재료'} ${label}에서 삭제`} onClick={()=>onRemove(id)}><Icon name="close"/></button></li>;})}</ul>;
}
