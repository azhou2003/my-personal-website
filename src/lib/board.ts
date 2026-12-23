import { z } from 'zod';
import { external } from './content';
import station from '@/content/board/station.json';
import photo from '@/content/board/photo.json';
import letter from '@/content/board/letter.json';
import note from '@/content/board/note.json';
import ticket from '@/content/board/ticket.json';
import label from '@/content/board/label.json';
import social from '@/content/social.json';
import crew from '@/content/crew.json';
import quotes from '@/content/quotes.json';

const ABOUT_LINK_ICONS = ['email','github','linkedin','external','goodreads','blog','steam'] as const;
const text = z.string().trim().min(1);
const link = z.object({
  icon: z.enum(ABOUT_LINK_ICONS), label: text,
  href: z.union([external,z.string().regex(/^mailto:[^\s@]+@[^\s@]+$/),z.string().regex(/^\/[a-z0-9/-]*$/i)]),
});
const pin = z.object({
  title: text, paragraphs: z.array(text).min(1), links: z.array(link).default([]),
});

export function boardContent() {
  return {
    photo: z.object({src:z.string().regex(/^\/[^/]/),alt:text,caption:text}).parse(photo),
    letter: pin.parse(letter), note: pin.parse(note), ticket: pin.parse(ticket),
    label: text.parse(label.text),
  };
}

export function stationContent() {
  const color = z.string().regex(/^#[a-f\d]{6}$/i);
  return {
    board: z.object({title:text, summary:text, action:text}).parse(station),
    social: z.array(link).parse(social),
    crew: z.array(z.object({name:text,role:text,planet:text,story:text,accent:color,shade:color})).length(8).parse(crew),
    quotes: z.array(z.object({text,author:text})).min(1).parse(quotes),
  };
}
