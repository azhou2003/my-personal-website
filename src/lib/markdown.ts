import matter from 'gray-matter';
import { remark } from 'remark';
import breaks from 'remark-breaks';
import gfm from 'remark-gfm';
import math from 'remark-math';
import toHtml from 'remark-rehype';
import sanitize, { defaultSchema } from 'rehype-sanitize';
import katex from 'rehype-katex';
import highlight from 'rehype-highlight';
import stringify from 'rehype-stringify';
import { z } from 'zod';
import { files, newest } from './content';
import type { Post } from './types';
import type { Root, Element } from 'hast';

const schema = z.object({
  title: z.string().trim().min(1), date: z.iso.date(), updated: z.iso.date().optional(),
  summary: z.string(), draft: z.boolean().default(false),
});

function published() {
  return files('posts', '.md').flatMap(({slug, read}) => {
    if (slug === 'markdown-qa-showcase' && process.env.NODE_ENV === 'production') return [];
    const { data, content } = matter(read());
    const { draft, ...meta } = schema.parse(data);
    if (draft) return [];
    const words = content.replace(/```[\s\S]*?```|<[^>]*>/g, ' ').trim().split(/\s+/);
    return [{ post: { ...meta, slug, minutes: Math.max(1, Math.ceil(words.length / 200)) }, content }];
  }).sort((a,b) => newest(a.post,b.post));
}

export const posts = (): Post[] => published().map(entry => entry.post);

// Sanitization prefixes footnote IDs but leaves hrefs alone. Match the links
// to those protected IDs without disabling the sanitizer's clobber protection.
function footnoteLinks() {
  function visit(node: Root | Element) {
    for (const child of node.children) {
      if (child.type !== 'element') continue;
      const {href,dataFootnoteRef,dataFootnoteBackref}=child.properties;
      if (child.tagName==='a' && (dataFootnoteRef!==undefined || dataFootnoteBackref!==undefined)
        && typeof href==='string' && href.startsWith('#')) {
        child.properties.href=`#${defaultSchema.clobberPrefix}${href.slice(1)}`;
      }
      visit(child);
    }
  }
  return visit;
}

// Run after sanitization so only a recognized marker can set the callout style.
function callouts() {
  function visit(node: Root | Element) {
    for (const child of node.children) {
      if (child.type !== 'element') continue;
      visit(child);
      if (child.tagName !== 'blockquote') continue;
      const paragraph = child.children.find((n): n is Element => n.type === 'element');
      const first = paragraph?.children[0];
      if (paragraph?.tagName !== 'p' || first?.type !== 'text') continue;
      const marker = /^\s*\[!(QUOTE|NOTE|TIP|WARNING|WARN)\]\s*/i.exec(first.value);
      if (!marker) continue;
      const kind = marker[1].toLowerCase();
      child.properties.dataCallout = kind === 'warn' ? 'warning' : kind;
      first.value = first.value.slice(marker[0].length);
      if (!first.value) {
        paragraph.children.shift();
        const next = paragraph.children[0];
        if (next?.type === 'element' && next.tagName === 'br') paragraph.children.shift();
        if (!paragraph.children.length) child.children.splice(child.children.indexOf(paragraph),1);
      }
    }
  }
  return visit;
}

export async function renderMarkdown(content: string) {
  return String(await remark().use(gfm).use(breaks).use(math).use(toHtml, {clobberPrefix:''})
    .use(sanitize).use(footnoteLinks).use(callouts).use(katex, {trust: false}).use(highlight).use(stringify).process(content));
}

export async function article(slug: string) {
  const entry = published().find(entry => entry.post.slug === slug);
  if (!entry) return null;
  return { ...entry.post, html: await renderMarkdown(entry.content) };
}
