'use client';

import { useEffect, useRef } from 'react';
import { PanelLink } from '@/components/ui/Panel';
import type { Post } from '@/lib/types';
import { formatDate } from '@/lib/date';
import styles from '@/components/ui/Panel.module.css';

// In-memory only; restore the list on Back, not after a fresh visit.
let selection: {slug:string; top:number} | undefined;

export function Catalog({posts}: {posts:Post[]}) {
  const list=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      if (!selection || !list.current) return;
      list.current.scrollTop=selection.top;
      document.getElementById(`entry-${selection.slug}`)?.focus({preventScroll:true});
      selection=undefined;
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return <div className={styles.catalog}>
    <div className="flex items-center justify-between"><h1>All logs</h1><b>{posts.length} entries / newest first</b></div>
    <div ref={list} className={styles.entries} onKeyDown={e=>{
      if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const links=Array.from(e.currentTarget.querySelectorAll('a'));
      links[links.indexOf(e.target as HTMLAnchorElement)+(e.key==='ArrowUp'?-1:1)]?.focus();
    }}>
      {posts.length===0 && <p>No entries yet.</p>}
      {posts.map((post,i)=><PanelLink key={post.slug} id={`entry-${post.slug}`} href={`/blog/${post.slug}`}
        onClick={()=>{selection={slug:post.slug,top:list.current?.scrollTop ?? 0};}}>
        <b>Log {String(i+1).padStart(2,'0')}　 /　 {formatDate(post.date)}</b>
        <h2>{post.title}</h2><p>{post.summary}</p>
      </PanelLink>)}
    </div>
  </div>;
}
