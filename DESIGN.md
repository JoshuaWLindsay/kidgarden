# Kid Garden design decisions · working draft

Codex leads design for now. Joshua sets the direction and can change it at any time. Claude can continue implementation from this file if a session stops.

**Before each change**, update the handoff below first. Write down what you intend to change, why, which files you expect to touch, and the next concrete step. Afterward record what actually landed and what you verified. Keep the handoff short enough to read at a glance. Never depend on a final chat message to preserve a decision.

## Handoff · December 23, 2026

- **Baseline** — Local `main` and the local reference to `origin/main` were both at `ef22f41` before the Christmas edition. Claude completed the homepage and Wilfred’s Garden just before it. The earlier Carrot Quest work is in `317b78d`. Check `git status -sb` and the latest commits before resuming. An interrupted change may already be partly implemented. Leave unrelated ZIPs and audio in the project root alone.
- **Done** — Both `AGENTS.md` and `CLAUDE.md` point here and describe the handoff rule.
- **Done** — The first tap now shows the animal's picture, count and fact on the map. A visual cue helps children follow clues. Glints on the water and brighter lights at night respect pause.
- **Done** — `/games` keeps the ten games first and adds a wide Explore Garden entrance and four illustrated reading and coloring choices. All fifteen activities are now represented. The six map landmarks still open their activities directly.
- **Done · room** — `app/carrot-quest/` now fills the viewport with a single room. The cage, Wilfred and the maze are independent objects with contact shadows. On tall screens the cage sits above the maze. Drag to the maze’s actual bounds or use two taps. Escape or tapping the cage puts Wilfred back. The Treehouse button preserves the current run until the page closes. `app/wilfreds-garden/` reuses the room and cage for feeding. Keep the old artwork until asset cleanup is deliberate.
- **Done · continuity** — `components/GardenWorld.tsx` and `app/garden.css` follow map time and season. Carrot Quest reads the pause preference. The portrait camera keeps visible side passages when Wilfred meets a wall. Keep controls clear of his ears.
- **Done · Christmas** — `public/garden-hub/season.js` defaults to Christmas in December. Journal switches editions for the tab using `kidgarden-season`. Each bauble has a separate `kidgarden-ornament-<color>` key. The red one hangs on the cage, the blue one sits by the garden instructions and painting the Art Studio star awards gold. The fir on the home map gives clues and displays finds. A pending return message centers the map on the tree. Preserve the original music, with light answering bells in December mode. The seasonal maps and room backgrounds live beside their regular counterparts. Other details include peppermint flight rings, tree card backs, a striped board and holly in Explore Garden.
- **Done · Claude's browser review** — Fixed touch dragging in the treehouse, feeding buttons covered by the cage's shadow, sideways scrolling while feeding, tiled seasonal backgrounds in the three card and coloring games, and a flash of the summer theme before Christmas or night. Wilfred no longer shows through the opening climb, the ornament message clears his head, and the moth moved to the flowers left of the greenhouse so it no longer hides the gold bauble. The race says "rings", not "gold rings".
- **Keep in step** — The first-paint script in `components/GardenWorld.tsx` repeats the time and season rules in its `refresh()` and in `season.js`. Styles for elements inside `.garden` must outrank `.garden :is(a, button)`, which sets `touch-action`.
- **Verification** — Lint, types, build and all six `scripts/test-*.cjs` pass. Played in headless Chrome with mouse and emulated touch at 1280×800, 390×844, 740×360 and 820×1180: pickup, drag, return and resume, all five mazes, feeding, every animal friend, the ornament hunt, both editions by day and night, every route, and full races. Run the hub test after building. Not tested: Safari, Firefox, real phones or tablets, and how the music sounds.
- **Next step** — Try the treehouse drag, feeding and first-tap music on a real iPad or phone, and listen to the volume balance. Then choose from the ideas below. The Christmas edition, treehouse room and these fixes were committed together to `main` on December 23.

## Design direction

The garden is a place a child can get to know. Let children enter a familiar landmark, do something with their hands, see a consequence and return to discover what changed.

| Decision | Reason and implementation |
| --- | --- |
| Preserve the painted panorama and six entrances | The same paths, doors and landmarks line up by day and night. Keep the Treehouse, Greenhouse, Alpine Lake, Art Studio, Wilfred’s Garden and Lily Pond directly tappable. Keep an illustrated directory for children who know what they want. |
| Put the camera at the child's or animal's height | Carry Wilfred from his cage to the maze, then see over his ears. Walls hide upcoming turns. Vegetables rest on lighter magnetic floor tiles. Sniff helps with the next three steps. Use a cutaway when seeing underground is the lesson. |
| Teach through small discoveries | Let children guess, try, observe and try again. Wilfred’s Garden uses root growth, water and sunshine experiments, harvesting and feeding. Pair short instructions with pictures. Provide tap alternatives to dragging and respect reduced motion. |
| Give the garden a familiar sound | Keep the existing Web Audio theme in `public/garden-hub/music.js`. It slows down at night and remembers mute. Allow browser gesture requirements. Avoid competing soundtracks. No ambient recording was installed. |
| Preserve continuity | Keep local finds, visits and settings in `kidgarden-hub-v1`, the tab's day/night choice in `kidgarden-hub-time`, and planted crops in `kidgarden-wilfred-v1`. The homepage reads garden needs. Preserve existing saves. |

## Future ideas, in order

1. Let Wilfred explore the hut and water bottle in his cage. Preserve the quick route to his maze.
2. Connect discoveries across the journal, garden and treehouse, including a backpack for things a child has collected.
3. Let a child fly from blossom to blossom as a bee, then discover how a fruit begins to grow.
4. Expand the pond and woodland through animal perspectives and hands-on natural history.

These are proposals. Check the current request and repository before starting one.
