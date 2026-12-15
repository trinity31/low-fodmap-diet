import {useEffect,useState} from 'react';
import {Icon} from './shared';

export function BackToTop(){
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const update=()=>setVisible(window.scrollY>window.innerHeight);
    update();
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    return ()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update);};
  },[]);

  function scrollToTop(){
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top:0,behavior:reducedMotion?'instant':'smooth'});
    document.querySelector<HTMLHeadingElement>('h1')?.focus({preventScroll:true});
  }

  return visible?<button className="back-to-top" type="button" aria-label="맨 위로" onClick={scrollToTop}><Icon name="arrow"/><span>맨 위로</span></button>:null;
}
