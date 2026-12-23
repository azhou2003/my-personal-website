'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './Panel.module.css';

// Set only when Next handles an internal navigation, never for a new tab or reload.
const origins = new Map<string, { path: string; trigger: HTMLElement | null }>();

export function PanelLink({href, children, ...props}: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const path = usePathname();
  return <Link {...props} href={href} scroll={false} onNavigate={()=>{
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    origins.set(href, { path, trigger });
  }}>{children}</Link>;
}

type Props = { children: ReactNode; tone: 'library'|'about'; label: string; footer?: ReactNode };

export function Panel({children, tone, label, footer}: Props) {
  const node=useRef<HTMLDialogElement>(null);
  const router=useRouter();
  const path=usePathname();
  function close() {
    if (origins.has(path)) router.back();
    else router.replace('/');
  }
  useEffect(()=>{
    const dialog=node.current!;
    dialog.showModal();
    return ()=>{
      dialog.close();
      const origin=origins.get(path);
      if (origin?.path===window.location.pathname) origin.trigger?.focus({preventScroll:true});
    };
  },[path]);
  return <dialog ref={node} className={`${styles.panel} ${styles[tone]}`} aria-label={label}
    onCancel={e=>{e.preventDefault();close();}}
    onClick={e=>{if(e.target===e.currentTarget) close();}}>
    <div className={styles.surface}>
      <header><span>{label}</span><button onClick={close} aria-label="Close">[ ESC ]　 CLOSE　×</button></header>
      <div className={styles.content}>{children}</div>
      {footer && <footer>{footer}</footer>}
    </div>
  </dialog>;
}
