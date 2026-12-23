import { notFound } from 'next/navigation';
import { Panel, PanelLink } from '@/components/ui/Panel';
import styles from '@/components/ui/Panel.module.css';
import { article,posts } from '@/lib/markdown';
import { formatDate } from '@/lib/date';

type Route = {params: Promise<{slug:string}>};
export const dynamicParams=false;
export function generateStaticParams() {return posts().map(({slug})=>({slug}));}
export async function generateMetadata({params}:Route) {
  const {slug}=await params;
  const post=posts().find(p=>p.slug===slug);
  if(!post) notFound();
  return {title:post.title,description:post.summary,alternates:{canonical:`/blog/${slug}`}};
}
export default async function Reader({params}:Route) {
  const {slug}=await params;
  const current=await article(slug);
  if (!current) notFound();
  const list=posts(); const i=list.findIndex(p=>p.slug===slug); const next=list[i+1];
  return <Panel tone="library" label={`Library　//　Log ${String(i+1).padStart(2,'0')}`} footer={<>
    <PanelLink href="/blog">‹　All logs</PanelLink>
    {next && <PanelLink href={`/blog/${next.slug}`}>{next.title}　›</PanelLink>}
  </>}>
    <article className={styles.reader}>
      <h1>{current.title}</h1>
      <b>{formatDate(current.date)}　 ·　 {current.minutes} min read{current.updated && `　 ·　 Updated ${formatDate(current.updated)}`}</b>
      <div dangerouslySetInnerHTML={{__html:current.html}} />
    </article>
  </Panel>;
}
