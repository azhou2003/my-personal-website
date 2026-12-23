import { z } from 'zod';
import { files, external, newest } from './content';
import type { Project } from './types';

const schema = z.object({
  title: z.string().trim().min(1), date: z.iso.date(), description: z.string().min(1),
  link: external.optional(), tags: z.array(z.string()).default([]),
  images: z.array(z.string()).default([]),
});

export function projects(): Project[] {
  return files('projects', '.json').map(({slug, read}) => ({
    slug, ...schema.parse(JSON.parse(read())),
  })).sort(newest);
}
