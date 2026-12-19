# CLAUDE.md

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

`app/page.tsx` is a full-screen iframe around the garden map in `public/garden-hub/` (plain HTML, CSS and JS, same pattern as Explore Garden below). The `destinations` array in `hub.js` is the directory of every activity route; keep it, and the five fallback anchors in `index.html`, in step with the routes under `app/`. The page sets no metadata of its own, so the title comes from `app/layout.tsx`.

### Explore Garden (`/explore`)

The exception to the conventions below. `app/explore/page.tsx` is a full-screen iframe around a self-contained static page in `public/garden-discoveries/` (plain HTML, CSS and JS — deliberately not React or Tailwind). The `pages` array in `garden.js` holds the discoveries' text, hotspot positions and image tiles. The "More to explore" links in `index.html` are the only links to `/guinea-pig-garden`, `/garden-guardians`, `/garden-habitats` and `/coloring-pages`; links inside the iframe need `target="_top"`.

### Falcon Racing (`/falcon-racing`)

Same pattern as Explore Garden: `app/falcon-racing/page.tsx` is a full-screen iframe around the static Alpine Lake race in `public/alpine-race/` (plain HTML, CSS and JS, no bundler). `race.js` holds the course and race rules and is covered by `node scripts/test-alpine-race.cjs`; `scene.js` and `birds.js` are ES modules that draw it in 3D with the three.js copy in `vendor/` (regenerate with `node scripts/vendor-alpine-three.cjs`), and `hud.js` draws the text on a 2D canvas above. The earlier three.js race (`components/FalconRacingGame.tsx`, `lib/falcon-race.ts`, `lib/falcon-audio.ts`) is kept but not mounted on any route; do not render both at once.

### Memory Match, Tic-Tac-Toe and Coloring (`/memory-match`, `/tic-tac-toe`, `/coloring-game`)

Same pattern again: each of the three pages is a full-screen iframe around one static page, `public/garden-play/index.html`, and the part of the address after `#` (`#memory-match`, `#tic-tac-toe`, `#coloring-game`) picks the game. `games.js` holds all three games and the shared sticker book (local storage key `kidgarden-play-v1`); `art.js` draws the eight animal friends as SVG, used for cards, pieces, stickers and coloring pictures. `games.css` uses `public/garden-hub/map.webp` as its background, so keep that image. The tabs inside the page link to the three routes with `target="_top"`.

### Components

- `components/TopRightNav.tsx` — navigation bar included on game pages for returning home
- `components/Carousel.tsx` — reusable carousel
- `components/ui/button.tsx` — Shadcn/ui button (style: "new-york", base color: neutral)

### Styling conventions

- Tailwind CSS utility classes throughout; no CSS modules
- Green/emerald color scheme (`from-green-50 to-emerald-100` gradients) for garden aesthetic
- Dark mode via `dark:` Tailwind prefix (class strategy)
- CSS custom properties (HSL format) for theme colors defined in `globals.css`
- `@/*` path alias maps to the repo root

### Game pattern

The React games (the ones not described above as static pages) follow a consistent pattern:
1. `"use client"` directive at top
2. TypeScript interfaces for game state (e.g., `Card`, `GameState`)
3. State managed entirely with React hooks
4. `useRef` for timeout cleanup on unmount
5. `TopRightNav` included for navigation
