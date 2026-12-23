'use client';

import Image from 'next/image';
import { PanelLink as Link } from '@/components/ui/Panel';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { stationContent } from '@/lib/board';
import type { Post, Project } from '@/lib/types';
import { Scene } from './Scene';
import styles from './Station.module.css';

type Content = ReturnType<typeof stationContent>;
type Props = Content & { posts: Post[]; projects: Project[] };
const two = (n: number) => String(n).padStart(2, '0');
const chart = { github:[21,49], linkedin:[59,18], email:[116,40] };
const destinations = Object.values(chart);
const route = destinations.slice(1).map(([x,y],i)=>{
  const [fromX,fromY]=destinations[i];
  const dx=x-fromX, dy=y-fromY;
  const inset=16/Math.hypot(dx,dy);
  return `M${fromX+dx*inset} ${fromY+dy*inset} L${x-dx*inset} ${y-dy*inset}`;
}).join(' ');

function Workshop({projects}: Pick<Props,'projects'>) {
  const [index,setIndex] = useState(0);
  const project = projects[index];
  return <section className={styles.workshop} aria-label="Projects">
    <h2>Projects <small>{project ? `${two(index+1)} / ${two(projects.length)}` : '00'}</small></h2>
    {project ? <>
      <div className={styles.project} aria-live="polite">
        <strong className="block truncate">{project.title}</strong>
        <span className="line-clamp-2">{project.description}</span>
        {project.link && <a href={project.link} id="project-link" target="_blank" rel="noopener noreferrer">OPEN PROJECT →</a>}
      </div>
      {projects.length>1 && <div className={styles.arrows}>
        <button aria-label="Previous project" onClick={()=>setIndex((index+projects.length-1)%projects.length)}>‹</button>
        <button aria-label="Next project" onClick={()=>setIndex((index+1)%projects.length)}>›</button>
      </div>}
    </> : <p>No projects yet.</p>}
  </section>;
}

function CrewLog({crew,paused}: Pick<Props,'crew'> & {paused:boolean}) {
  const [{index,previous},select] = useState({index:0,previous:-1});
  const [hovered,setHovered] = useState(false);
  const screen = useRef<HTMLElement>(null);
  useEffect(()=>{
    if(paused || hovered) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer = window.setInterval(()=>{
      if(document.hidden || reduced.matches || screen.current?.querySelector(':focus-visible')) return;
      select(({index})=>({previous:index,index:(index+1)%crew.length}));
    },5000);
    return ()=>window.clearInterval(timer);
  },[crew.length,paused,hovered]);
  const backwards=(index-previous+crew.length)%crew.length>crew.length/2;
  return <section ref={screen} className={styles.crew} aria-label="Crew log"
    onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}>
    <h2>Crew log <small>{two(index+1)} / {two(crew.length)}</small></h2>
    <div className={styles.slides} data-backwards={backwards} data-moving={previous!==-1}>
      {crew.map((member,i)=>i!==previous && i!==index ? null :
        <div key={member.name} className={styles.record} aria-hidden={i!==index}>
          <Image unoptimized className="pixel" src={`/crossroads/profiles/${member.name.toLowerCase()}.png`} width={33} height={40} alt="" />
          <div><strong>{member.name}　/　{member.role}</strong>
            <b style={{color:member.accent}}>Homeworld · {member.planet}</b>
            <p>{member.story}</p>
          </div>
          <Image unoptimized className={`${styles.homeworld} pixel`} src={`/crossroads/homeworlds/${member.planet.toLowerCase()}.png`} width={32} height={32} alt="" />
        </div>)}
    </div>
    <div className={styles.dots}>{crew.map((c,i)=><button key={c.name} aria-pressed={i===index} aria-label={`Show ${c.name}`} onClick={()=>{if(i!==index) select({previous:paused?-1:index,index:i});}} />)}</div>
  </section>;
}

function Social({social}: Pick<Props,'social'>) {
  return <section className={styles.chart} aria-label="Social links">
    <svg aria-hidden="true" className={styles.route} viewBox="0 0 138 72">
      <path d={route} />
    </svg>
    {social.map(link=>{
      if (!(link.icon in chart)) return null;
      const [x,y]=chart[link.icon as keyof typeof chart];
      return <a key={link.icon} style={{left:`${100*x/138}%`,top:`${100*y/72}%`}} href={link.href} aria-label={link.label}>
        <Image unoptimized className={styles.logo} src={`/crossroads/chart-${link.icon}.png`} width={37} height={31} alt="" />
      </a>;
    })}
  </section>;
}

function Receiver({quotes}: Pick<Props,'quotes'>) {
  const [channel,tune]=useState(0);
  useEffect(()=>{
    // Pick the first signal in the browser, after the static HTML has hydrated.
    const frame=requestAnimationFrame(()=>tune(Math.floor(Math.random()*quotes.length)));
    return ()=>cancelAnimationFrame(frame);
  },[quotes.length]);
  const quote=quotes[channel];
  return <footer className={styles.footer}>
    <div><small>AZ-01　/　STATUS</small><b>ONLINE</b></div>
    <section aria-live="polite" aria-atomic="true">
      <small>INCOMING TRANSMISSION</small>
      <span style={{'--length':quote.text.length} as CSSProperties}>“{quote.text}”</span>
      <cite>— {quote.author}</cite>
    </section>
    {quotes.length>1 && <button aria-label="Tune to next transmission" title="Tune to next transmission"
      onClick={()=>tune(current=>(current+1)%quotes.length)}>
      <i aria-hidden="true" key={channel}/> SCAN　»
    </button>}
  </footer>;
}

export function Station({board,social,posts,projects,crew,quotes}: Props) {
  const path = usePathname();
  const [paused,setPaused] = useState(false);
  const stopped=paused || path!=='/';
  return <main className={styles.scene} data-stopped={stopped} aria-label="Crossroads space station">
    <Scene paused={stopped} />
    <div className={styles.station}>
      <div className={styles.interior}>
        <b className={styles.name}>AZ / CROSSROADS</b>
        <Link href="/about" className={styles.about} id="about-link">
          <span className={styles.frame} />
          <div className={styles.note}>
            <h1>{board.title}</h1><p>{board.summary}</p><b>{board.action}　→</b>
          </div>
        </Link>
        <section className={styles.library} aria-label="Latest writing">
          <h2>Blog posts <small>Latest</small></h2>
          {posts.map((post,i)=><Link key={post.slug} id={`post-${post.slug}`} href={`/blog/${post.slug}`}>
            <b>{two(i+1)}</b><span className="truncate">{post.title}</span><b>›</b>
          </Link>)}
          <Link href="/blog" id="catalog-link"><b>+</b><strong>VIEW MORE</strong><b>›</b></Link>
        </section>
        <Workshop projects={projects} />
        <CrewLog crew={crew} paused={stopped} />
        <Social social={social} />
        <Receiver quotes={quotes} />
      </div>
    </div>
    <button className={styles.pause} aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused?'▶ Resume motion':'Ⅱ Pause motion'}</button>
  </main>;
}
