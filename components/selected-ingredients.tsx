import {Icon} from './icon';

type Props={
  foods:{id:string;name:string}[];
  ids:string[];
  onRemove:(id:string)=>void;
  emptyMessage:string;
};

export function SelectedIngredients({foods,ids,onRemove,emptyMessage}:Props) {
  const names=new Map(foods.map(food=>[food.id,food.name]));
  if(!ids.length)return <p className="selected-ingredients-empty" role="status">{emptyMessage}</p>;
  return (
    <ul className="selected-ingredients" aria-live="polite">
      {[...new Set(ids)].map(id=>{
        const name=names.get(id)??`${id} (저장된 재료)`;
        return (
          <li className="selected-ingredient" key={id}>
            <span className="selected-ingredient-name">{name}</span>
            <button className="selected-ingredient-remove" type="button" aria-label={`${name} 삭제`} onClick={()=>onRemove(id)}>
              <Icon name="close" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
