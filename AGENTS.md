# Crossroads development guide

## Commands

- Work from the repository root. Use Node 22.13+ within the 22.x line (`.nvmrc`) and npm. Check `node -v` before installing; older Node 20 releases can fail while loading PostCSS. A local Node executable in `node_modules` is removed by `npm ci`.
- Run `npm ci` on a fresh checkout and `npm run dev` for development. Stop this project's dev server before reinstalling on Windows if it locks the native Next.js compiler.
- Run `npm run lint`, `npm test`, then `npm run build` before shipping. The build includes Next.js route and TypeScript validation. `npm start` serves the production output. Tests run via `tsx` and Node's test runner in `tests/crossroads.test.ts`.
- Vercel builds the root app with the Next.js preset. Keep package.json and package-lock.json in sync. Never import or load assets from `archive/v1` or `prototypes`: `.vercelignore` excludes both, and the latter is local-only. Preserve the archive when working on the current app.

## Application Structure

- `src/app/layout.tsx` loads server content and mounts the persistent `Station`. `src/app/page.tsx` intentionally returns null. The station remains mounted while `/about`, `/blog`, and `/blog/[slug]` render route-backed dialogs. Keep filesystem reads on the server.
- Use the `@/*` alias for `src/*` imports.
- Home controls and canvas hosts live in `src/features/home/components/`. `src/features/blog/components/Catalog.tsx` owns the log list selection. Use `Panel` and `PanelLink` in `src/components/ui/Panel.tsx` for internal overlays. Check Escape, focus restoration, browser Back/Forward, and direct loads after route changes.
- The chart is for external social/contact links only. Only the workshop's **Open Project** action links out. There is no project detail route or site navigation menu.

## Content And Build Behavior

- Blog posts are filesystem content in `src/content/posts/*.md`; filenames become slugs. `src/lib/markdown.ts` owns parsing, sanitization, syntax highlighting, math, reading-time calculation, and production filtering.
- `markdown-qa-showcase.md` is intentionally unavailable in production, including direct slug routes. Do not use it as a public post.
- Portfolio projects (`src/content/projects/*.json`) are read directly by `src/lib/portfolio.ts`; preserve the `PortfolioProject` shape in `src/lib/types.ts`.
- `src/lib/board.ts` validates `src/content/board/*.json`, `social.json`, `crew.json` and `quotes.json` at build time. See README.md for the individual pin files. Keep social icons aligned with `ABOUT_LINK_ICONS`, the chart coordinates in `Station.tsx`, and the symbol IDs in `public/crossroads/social.svg`.
- Public paths start at `public/` (e.g. `/crossroads/portrait.png`). Check filename case for Linux. Keep post front matter dates quoted, preserve Markdown line breaks, and test callouts using the sanitized HTML output.

## Rendering and motion

- Target desktop. Fit the entire station at normal zoom; expanded content scrolls inside the dialog. HTML overlays and `station.png` share a centered 1280 × 720 coordinate system. `src/animation/layout.json` defines the 512 × 563 interior at (384, 97). Room, door and crew positions are relative to that origin. Update the artwork, hit targets and geometry together.
- Keep exterior window cutouts transparent so they show the same sky as the rest of the viewport. `src/animation/sky.ts` draws the 640 × 360 scene. Update the still fallback in `public/crossroads/space/sky.png` when changing its composition.
- `Scene.tsx` owns engine lifetime; `src/animation/engine.ts` owns the animation clock. Keep frame state out of React. Preserve pause, tab visibility, open-dialog and reduced-motion behavior. The station should still be usable if animation assets fail to load.
- `src/animation/crew.ts` owns walking and lift scheduling. Main rooms share the **rightmost upper door** (`atrium`, rests closed). Enter and exit through clipped room edges, keep a clear path, and serialize lift use. Sprite cells are 40 × 44 with front/right/back/left rows. The eight character names must match the lowercase crew, door and profile sprite filenames.
- For visual changes check 2560 × 1440, 1920 × 1080, 1440 × 900 and 1366 × 768. Verify terminal text, controls, artwork alignment and browser console errors. Check the deployment preview for missing images and verify `/blog/markdown-qa-showcase` returns 404 in production.

## Styling

- The site is dark-only: `src/app/layout.tsx` applies `className="dark"` to `<html>` and `src/app/globals.css` sets `color-scheme: dark`. Do not add theme providers, persisted preferences, system-theme detection, switches, or light-mode behavior.
- Reuse semantic CSS variables from `src/app/globals.css` and the established Tailwind palette. The globals file also imports KaTeX styles used by rendered blog markdown.

## Configuration

- `next.config.ts` only permits Next image qualities `75` and `95`; use one of those values when adding an explicit `quality` prop.
- No CI, pre-commit hook, formatter configuration, workspace packages, or code generation configuration exists in this repository.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
