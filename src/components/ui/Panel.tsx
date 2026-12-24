'use client';

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './Panel.module.css';

// Remember the station control that opened the panel, even across several logs.
let stationTrigger: HTMLAnchorElement | null = null;

export function PanelLink({href, onNavigate, ...props}: Omit<ComponentProps<typeof Link>, 'href'|'ref'> & { href: string }) {
  const path = usePathname();
  const link = useRef<HTMLAnchorElement>(null);
  return <Link {...props} href={href} scroll={false} ref={link} onNavigate={event=>{
    onNavigate?.(event);
    if (path === '/') stationTrigger=link.current;
  }} />;
}

type Props = { children: ReactNode; tone: 'library'|'about'; label: string; footer?: ReactNode };

export function Panel({children, tone, label, footer}: Props) {
  const node=useRef<HTMLDialogElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const content=useRef<HTMLDivElement>(null);
  const router=useRouter();
  const path=usePathname();
  function close() {
    if (tone==='about' && stationTrigger?.pathname===path) router.back();
    else router.replace('/',{scroll:false});
  }
  useLayoutEffect(()=>{
    const dialog=node.current!;
    dialog.showModal();
    return ()=>{
      dialog.close();
      requestAnimationFrame(()=>{
        if (window.location.pathname!=='/' || document.querySelector('dialog[open]')) return;
        stationTrigger?.focus({preventScroll:true});
        stationTrigger=null;
      });
    };
  },[]);
  useLayoutEffect(()=>{
    // Next may reuse the same dialog and scroller when moving between logs.
    if (content.current) content.current.scrollTop=0;
    closeButton.current?.focus({preventScroll:true});
  },[path]);
  return <dialog ref={node} className={`${styles.panel} ${styles[tone]}`} aria-label={label}
    onCancel={e=>{e.preventDefault();close();}}
    onClick={e=>{if(e.target===e.currentTarget) close();}}>
    <div className={styles.surface}>
      <header><span>{label}</span><button ref={closeButton} type="button" onClick={close} aria-label="Close">[ ESC ]　 CLOSE　×</button></header>
      <div ref={content} className={styles.content}>{children}</div>
      {footer && <footer>{footer}</footer>}
    </div>
  </dialog>;
}
