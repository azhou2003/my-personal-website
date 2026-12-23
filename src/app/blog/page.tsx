import { posts } from '@/lib/markdown';
import { Catalog } from '@/features/blog/components/Catalog';
import { Panel } from '@/components/ui/Panel';

export const metadata={title:'All logs',alternates:{canonical:'/blog'}};
export default function Blog() {
  return <Panel tone="library" label="Library　//　Archive" footer={<span>↑ ↓　Select log　 /　 Enter　Read</span>}>
    <Catalog posts={posts()} />
  </Panel>;
}
