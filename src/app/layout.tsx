import type { Metadata } from 'next';
import { Station } from '@/features/home/components/Station';
import { posts } from '@/lib/markdown';
import { projects } from '@/lib/portfolio';
import { stationContent } from '@/lib/board';
import { site } from '@/lib/content';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Anjie Zhou · Crossroads', template: '%s · Anjie Zhou' },
  description: 'Writing and projects by Anjie Zhou, a software engineer in Austin.',
  icons: { icon: '/crossroads/profiles/pip.png' },
};

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en" className="dark"><body>
    <Station posts={posts().slice(0,2)} projects={projects()} {...stationContent()} />
    {children}
  </body></html>;
}
