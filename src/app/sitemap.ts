import { posts } from '@/lib/markdown';
import { site } from '@/lib/content';

export default function sitemap() {
  return ['/', '/about', '/blog', ...posts().map(p => `/blog/${p.slug}`)].map(path => ({url: site + path}));
}
