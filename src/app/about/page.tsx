import Image from 'next/image';
import { boardContent } from '@/lib/board';
import { Panel } from '@/components/ui/Panel';
import styles from '@/components/ui/Panel.module.css';

export const metadata={title:'About',alternates:{canonical:'/about'}};
export default function About(){
  const {photo,letter,note,ticket,label}=boardContent();
  return <Panel tone="about" label="About Anjie Zhou">
    <div className={styles.board}>
      <figure><Image src={photo.src} unoptimized width={230} height={240} className="pixel" alt={photo.alt}/><figcaption>{photo.caption}</figcaption></figure>
      {[letter,note,ticket].map((pin,i)=><section key={i}>
        {i===0?<h1>{pin.title}</h1>:<h2>{pin.title}</h2>}
        {pin.paragraphs.map(p=><p key={p}>{p}</p>)}
        {pin.links.map(l=><a key={l.href} href={l.href}>{l.label}　→</a>)}
      </section>)}
      <strong>{label}</strong>
    </div>
  </Panel>;
}
