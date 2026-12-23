This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Falcon Racing

Open `/falcon-racing` or choose **Falcon Racing** on `/games`.

The route shows the Alpine Lake race: Pip the peregrine against Ember the golden eagle
and Jet the common swift, through twelve gold rings. It is a static page in
`public/alpine-race/`, shown through an iframe by `app/falcon-racing/page.tsx`; open
`/alpine-race/index.html` to view it on its own.
Steer with WASD or arrow keys, hold Space or Shift to boost, P or Escape to pause, R to
restart. On a touch screen, drag the left stick and hold Boost. A cleared ring restores
boost; a miss briefly slows Pip. The speaker button switches wind and wing sounds. Best
times persist in browser local storage when available.

The lake is drawn in 3D with three.js (WebGL): `scene.js` builds the chase camera, water,
islands and rings, and uses the painted mountains as the backdrop; `birds.js` builds the
three feathered birds; `hud.js` draws titles and gauges on a canvas above. The rules in
`race.js` and the sound in `audio.js` do not depend on how the race is drawn. The page has
no bundler, so `vendor/` holds its own minified copy of three.js; after upgrading the
`three` package, refresh it with `node scripts/vendor-alpine-three.cjs`.

Run `node scripts/test-alpine-race.cjs` to simulate 54 races at three frame rates.

#### Earlier 3D race (kept, not mounted)

`components/FalconRacingGame.tsx` is the earlier three.js race. It is still in the project
but no route renders it, so only one race runs. It uses the supplied animated Pip GLB in
`public/models/falcon/`, the course logic in `lib/falcon-race.ts`, and the flight sound in
`lib/falcon-audio.ts` (Web Audio, no audio files: wind that strengthens with boost, and
wingbeats timed to the model's `Flap` clip). Run `node scripts/test-falcon-race.cjs` and
`node scripts/test-falcon-audio.cjs` for its ring-crossing, timer and wingbeat-timing checks.

### Home map

The home page is an illustrated garden with six places to enter: the Treehouse (Carrot Quest),
Greenhouse (Explore Garden), Alpine Lake (Falcon Racing), Art Studio (Coloring), Wilfred’s Garden
and the Lily Pond (Frog Invaders). **All activities** opens `/games` with ten games, Explore Garden,
three field guides and printable coloring pages. The map is a static page in
`public/garden-hub/`, shown through an iframe by `app/page.tsx`; open `/garden-hub/index.html` to
view it on its own.

- **Christmas** is on by default in December. Open the Journal to switch editions for this tab.
  Tap the fir beside the greenhouse for clues. Find the ornaments in the treehouse and
  Wilfred’s Garden, then paint the star on the Art Studio tree. Each find decorates the
  fir and stays in this browser, separately from animal discoveries and planted crops.
- **Day and night** follow the clock, from 7 pm to 6 am, until a child taps the sun or moon.
- **Six animal friends** are hidden in the garden, three by day and three at night. Tap one to
  see a fact. The Journal saves each discovery and offers picture clues for missing friends.
- **The yellow button** suggests one thing to do next: help with Wilfred’s vegetables, or look for a friend.
- **The theme music** is an original tune played by `music.js`, slower at night. Browsers hold
  sound back until the first tap or key press. The note button turns it off.

When a route is added or renamed, update the `destinations` list in `hub.js` (and the anchors in
`index.html` if it is one of the places on the map). Friends, visited places, music and the motion
setting are kept in browser local storage under `kidgarden-hub-v1`.

After `npm run build`, run `node scripts/test-garden-hub.cjs` to check links in the built
directory, first discoveries, clues, the Journal and music controls. The test simulates
audio playback. Listen in a browser to check the day and night arrangements.

### Explore Garden

Open `/explore` to tap through the garden panorama. It is a static page in `public/garden-discoveries/`, shown through an iframe by `app/explore/page.tsx`; open `/garden-discoveries/index.html` to view it on its own. The `pages` array in `garden.js` holds the text, hotspot positions and image tiles, and the "More to explore" links to the other garden pages are in `index.html`.

### Memory Match, Tic-Tac-Toe and Coloring

`/memory-match`, `/tic-tac-toe` and `/coloring-game` share one static page in `public/garden-play/`, shown through an iframe by each route; open `/garden-play/index.html#memory-match` (or `#tic-tac-toe`, `#coloring-game`) to view a game on its own. `games.js` holds the three games and the sticker book, and `art.js` draws the eight animal friends. Stickers are kept in browser local storage under `kidgarden-play-v1`; coloring pictures last only while the page is open, so **Save picture** downloads one as an SVG. The page background follows the map’s time and season.

### Games and field guides

The React activities share the map background, heading and navigation in
`components/GardenPage.tsx` and `app/garden.css`. The ten game choices are in
`app/games/page.tsx`. Each cover in `public/game-art/` uses its route name.
The directory also contains the playfield backgrounds and transparent animal sprites.

- **Frog Invaders** supports tapping the pond to aim and catch, on-screen controls,
  or the left/right arrows and Space.
- **Hawk Garden** supports tapping to fly and the Scare and Catch buttons, or
  WASD/arrows, Space and E.
- **Shark Frenzy** supports tapping to swim or WASD/arrows.
- **Pollinator Path** supports on-screen arrows, WASD or arrow keys.
  Collect both nectar drops and fly to the flower.

`components/FieldGuide.tsx` shows the entries defined on the Garden Guardians,
Garden Habitats and Guinea Pig Garden pages. Each entry has a picture, a short
description and a question with a revealable answer. Coloring Pages links to
the original PNGs for printing or downloading and to the online coloring game.

### Carrot Quest

Open `/carrot-quest` by the treehouse ladder. Drag Wilfred out of his cage to the
tiles, or select him and then the paw print. The view moves behind his ears.
The Treehouse button returns to his cage. Put him back in the maze to resume
at the same spot while the page stays open.
Tap the middle to walk, tap either side to turn, or swipe down to turn around.
The arrow pad, keyboard arrows and WASD do the same thing. Hold forward to
keep walking. Sniff highlights the next turn or step for three squares. Collect
optional lettuce on the way to the carrot. Restart keeps earlier mazes’ leaves.

`lib/carrot-quest.ts` builds the five mazes and handles movement. The canvas
renderer in `app/carrot-quest/scene.ts` casts rays against the same passages
used for movement. Run `node scripts/test-carrot-quest.cjs` to check camera
visibility, controls, hints, pickups and level transitions.

### Wilfred’s Garden

Open `/wilfreds-garden` to dig, plant carrots and lettuce, water them and watch
roots and leaves grow in two-week steps. Try a sunlight or water experiment
without changing the planted bed. Harvest a snack, then drag it to Wilfred or
tap to feed him. The speaker reads instructions on devices with speech synthesis.
The three plots, basket and meal counts are saved locally under `kidgarden-wilfred-v1`.

Run `node scripts/test-vegetable-garden.cjs` to check growth, experiments, meals
and saved games. The growth rates are simplified for play.
