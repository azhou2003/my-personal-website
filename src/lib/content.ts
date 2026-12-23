import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

export function files(folder: string, extension: string) {
  const dir = join(process.cwd(), 'src', 'content', folder);
  return readdirSync(dir).filter(file => file.endsWith(extension)).sort().map(file => ({
    slug: z.string().regex(/^[a-z0-9_-]+$/).parse(file.slice(0, -extension.length)),
    read: () => readFileSync(join(dir, file), 'utf8'),
  }));
}

type Dated = { date: string; slug: string };
export function newest(a: Dated, b: Dated) {
  return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);
}

export const external = z.url({ protocol: /^https?$/ });
export const site = 'https://anjiezhou.dev';
