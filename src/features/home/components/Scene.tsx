'use client';

import { useEffect, useRef } from 'react';
import { createEngine } from '@/animation/engine';
import styles from './Station.module.css';

// One lit suite per dome bay. Different periods keep neighboring lights out of sync.
const suites = [
  [600,71,27,-16], [613,68,19,-3], [626,64,31,-9], [640,70,23,-17],
  [653,65,17,-6], [667,69,29,-14], [679,71,21,-4],
];

export function Scene({paused}:{paused:boolean}) {
  const sky=useRef<HTMLCanvasElement>(null);
  const deck=useRef<HTMLCanvasElement>(null);
  const engine=useRef<ReturnType<typeof createEngine>>(undefined);
  useEffect(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function update(){
      const stop=paused || reduced.matches;
      if(!stop && sky.current && deck.current) engine.current??=createEngine(sky.current,deck.current);
      engine.current?.pause(stop);
    }
    update(); reduced.addEventListener('change',update);
    return ()=>reduced.removeEventListener('change',update);
  },[paused]);
  useEffect(()=>()=>{engine.current?.dispose();engine.current=undefined;},[]);
  return <div aria-hidden="true">
    <div className={styles.sky}><canvas ref={sky} width={640} height={360}/></div>
    <div className={`${styles.station} ${styles.art}`}>
      {suites.map(([x,y,period,delay])=><i key={x} className={styles.suite} style={{
        left:`${x/1280*100}%`, top:`${y/720*100}%`, animationDuration:`${period}s`, animationDelay:`${delay}s`,
      }}/>) }
      <div className={styles.interior}><canvas ref={deck} width={512} height={563}/></div>
    </div>
  </div>;
}
