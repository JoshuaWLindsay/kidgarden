# CLAUDE.md

Read [DESIGN.md](DESIGN.md) and check the working tree before resuming. Codex currently leads design. Before each change, update the handoff in DESIGN.md with the intended decision, reason, affected files and next step. Afterward record progress and verification so Codex or Claude can resume mid-task. Preserve work already in the checkout.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start development server
npm run build     # Production build
npm run start     # Start production server
npm run lint      # Run ESLint
```

Note: The npm scripts use a custom wrapper (`scripts/with-next.js`) that handles SWC binary resolution for cross-platform compatibility. Use `npm run dev` rather than `npx next dev` directly.

## Architecture

**Stack:** Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS + Shadcn/ui

This is a children's garden-themed educational web app with interactive games.

### App Router structure

All pages live under `app/` using Next.js App Router conventions. Each subdirectory is a route with a `page.tsx`.

- **Server components** (no `"use client"`) — used for static/display pages like the games list
- **Client components** (`"use client"`) — used for all interactive games, with `useState`/`useEffect`/`useRef`

### Home (`/`)

`app/page.tsx` is a full-screen iframe around the garden map in `public/garden-hub/` (plain HTML, CSS and JS, same pattern as Explore Garden below). The `destinations` array in `hub.js` names every activity route for the Journal; keep it, and the six place anchors in `index.html`, in step with the routes under `app/`. `day.webp` and `night.webp` are the same scene, so positions in `hub.css` and the `friends` array work for both. `gardenNeeds()` reads the save from Wilfred’s Garden, so its growth numbers must match `lib/vegetable-garden.ts`. `music.js` plays the theme with Web Audio; browsers only allow it after a first tap. `day.webp`, `night.webp`, `christmas-day.webp` and `christmas-night.webp` are also the backdrop of the other pages, chosen by time and season; `components/GardenWorld.tsx` and the script in the head of `public/garden-play/index.html` set these before the page is drawn. `map.webp` is no longer used. The page sets no metadata of its own, so the title comes from `app/layout.tsx`.

### Explore Garden (`/explore`)

The exception to the conventions below. `app/explore/page.tsx` is a full-screen iframe around a self-contained static page in `public/garden-discoveries/` (plain HTML, CSS and JS — deliberately not React or Tailwind). The `pages` array in `garden.js` holds the discoveries' text, hotspot positions and image tiles. The "More to explore" links in `index.html` link to `/guinea-pig-garden`, `/garden-guardians`, `/garden-habitats` and `/coloring-pages`; links inside the iframe need `target="_top"`.

### Falcon Racing (`/falcon-racing`)

Same pattern as Explore Garden: `app/falcon-racing/page.tsx` is a full-screen iframe around the static Alpine Lake race in `public/alpine-race/` (plain HTML, CSS and JS, no bundler). `race.js` holds the course and race rules and is covered by `node scripts/test-alpine-race.cjs`; `scene.js` and `birds.js` are ES modules that draw it in 3D with the three.js copy in `vendor/` (regenerate with `node scripts/vendor-alpine-three.cjs`), and `hud.js` draws the text on a 2D canvas above. The earlier three.js race (`components/FalconRacingGame.tsx`, `lib/falcon-race.ts`, `lib/falcon-audio.ts`) is kept but not mounted on any route; do not render both at once.

### Memory Match, Tic-Tac-Toe and Coloring (`/memory-match`, `/tic-tac-toe`, `/coloring-game`)

Same pattern again: each of the three pages is a full-screen iframe around one static page, `public/garden-play/index.html`, and the part of the address after `#` (`#memory-match`, `#tic-tac-toe`, `#coloring-game`) picks the game. `games.js` holds all three games and the shared sticker book (local storage key `kidgarden-play-v1`); `art.js` draws the eight animal friends as SVG, used for cards, pieces, stickers and coloring pictures. `games.css` uses the four home map pictures as its background. The tabs inside the page link to the three routes with `target="_top"`.

### React activities

- `components/GardenPage.tsx` provides the map backdrop, title and navigation. Shared styles live in `app/garden.css`.
- `app/games/page.tsx` lists ten games, Explore Garden, the three guides and printable coloring pages. Keep its paths and labels aligned with the home map. Run `node scripts/test-garden-hub.cjs` after a production build to check links, discoveries, the journal and music controls.
- Frog Invaders, Hawk Garden and Shark Frenzy use `components/GameIntro.tsx` for start and result screens and `lib/game-art.ts` for canvas sprites. Keep React state for the displayed scores and refs for frame updates. Clean up keyboard and animation handlers on unmount.
- Pollinator Path uses a responsive CSS grid with a keyboard and touch direction pad.
- `components/FieldGuide.tsx` renders the three nature guides from each route's entry data. Coloring Pages keeps printable downloads separate from the online coloring game.
- Optimized art lives in `public/game-art/`. The project's `@/*` path alias maps to its root.
