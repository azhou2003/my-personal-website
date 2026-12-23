# Crossroads

Anjie Zhou’s desktop portfolio and blog. The Next.js App Router serves the station at `/`, the corkboard at `/about`, and the log catalog and reader at `/blog` and `/blog/[slug]`.

Use Node 22.13+ within the 22.x line and npm from the repository root. With a compatible Node version manager, select the version in `.nvmrc` before installing.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For the application structure, content rules, animation coordinates and manual checks, see [AGENTS.md](AGENTS.md).

## Verify and deploy

```sh
npm run lint
npm test
npm run build
npm start
```

The production build checks TypeScript and generates static pages. Test the catalog, an individual post and `/about` by direct URL as well as from the station. Check that `/blog/markdown-qa-showcase` returns 404 in production.

On Vercel, use the repository root, Next.js preset, Node 22.x and the default output directory. No environment variables or external database are required. Review the Vercel preview before merging into the production branch. The development and production servers both default to port 3000; stop one before starting the other or pass `-- --port 3001`.

## Content

* `src/content/posts/*.md` uses filename slugs and YAML front matter (`title`, quoted `date` in YYYY-MM-DD format, `summary`, optional `updated` and `draft`). Drafts and the Markdown QA fixture do not ship in production.
* Start a blockquote with `> [!QUOTE]` for a centered quotation. `[!NOTE]`, `[!TIP]`, `[!WARN]` and `[!WARNING]` create highlighted callouts.
* `src/content/projects/*.json` uses title, description, date and an optional HTTP(S) link. **Open Project** goes directly to this link. Content is sorted newest first.
* In `src/content/board/`, `station.json` controls the small introduction on the station. The expanded board uses `photo.json` (public path, alt text and caption), `letter.json` (introduction), `note.json` (sticky note), `ticket.json` (ticket) and `label.json` (location strip). Letter, note and ticket each accept a title, paragraphs and optional links.
* `src/content/social.json` controls the five social destinations independently. `crew.json` and `quotes.json` drive the resident profiles and the receiver. The first quote is random; **SCAN** cycles through the list.

## Artwork and motion

`public/crossroads/` contains production assets. `src/animation/` owns timing, a 640 × 360 sky and a 512 × 563 character layer. The same sky is visible through transparent areas in the station PNG. All public room transfers pass through the rightmost door, `atrium`. One traveler at a time reserves the passage and lift. The controls use real links and buttons so that pausing motion does not disable the site.

The original site is preserved in [`archive/v1/`](archive/v1/). The optional design kit in `prototypes/` is local only. Neither directory is needed to build this application.
