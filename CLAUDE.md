# HYD → SEA: The Student's Journey

A playable 2D pixel-art side-scroller RPG. A student travels from Hyderabad to Seattle/Bellevue and lands a tech offer. Static Vite SPA, deployed to Vercel.

## Stack
- Vite + React + TypeScript + Tailwind CSS
- Game world: HTML5 Canvas. Classic (v1) is **procedural pixel art only**. Enhanced (v2) uses painted 640x360 scene backdrops bundled in `src/assets/scenes/` (no external image URLs, no runtime downloads); characters, props and effects are still drawn in code.
- Audio: Web Audio API synthesized sounds only (no audio files)
- Persistence: `localStorage` (progress, unlocked endings, inventory)

## Commands
- `npm install` — install deps
- `npm run dev` — dev server
- `npm run build` — must pass with **zero TypeScript or bundler errors** (run before declaring anything done)
- `npm run preview` — serve the production build

## Layout
```
src/
  App.tsx                 HUD overlay, inventory modal, dialogue box, ending summary
  game/
    engine.ts             game loop, physics, collision, particles (rain)
    scenes/               TitleScene, IndiaScene, AirportScene, BellevueScene, InterviewScene (.ts)
    minigames/            SuitcasePacker, VisaInterview, CodeDebugger
  data/story.json         dialogue trees, NPCs, item descriptions
vercel.json               static Vite SPA config (SPA rewrite to index.html)
README.md                 controls + deployment steps (keep concise)
```
Keep game logic in `src/game/`; React only renders UI chrome and reads/writes game state. Story text lives in `story.json`, not hardcoded in scenes.

## Rendering rules
- Fixed internal pixel resolution, scaled up by integer factor; canvas uses `image-rendering: pixelated`.
- Responsive container that fits the viewport without blurring.
- **Never use `ctx.fillText` / `ctx.font` on the game canvas.** It is anti-aliased and looks blurry at 320x180. Use `drawText()` from `src/game/pixelFont.ts` (5x7 bitmap font). Long dialogue and HUD text go in React DOM with a pixel web font, not on the canvas.
- Per-act palettes: Act 1 warm saffron/amber, Act 2 indigo/slate (palette shifts during the plane transition), Act 3 cool rainy blue-grey with diagonal rain particles.

## Controls
- Move: WASD / Arrow keys · Sprint: `Shift` · Interact: `E` · Inventory: `I`
- Mobile: on-screen touch controls (d-pad, interact, sprint, inventory). Must work without a keyboard.

## Core systems
- **HUD top bar:** currency (`₹` in India → auto-converts to `$` on US landing), Energy/Stamina (drains on sprint/study; restored by chai/coffee/rest), DSA/CS skill points, Network/Connections, Day counter + chapter.
- **Inventory:** Passport, I-20, Mom's Spice Box, Pressure Cooker, Winter Jacket, ORCA Transit Card, LeetCode Notes (descriptions in `story.json`).
- **Audio cues:** footsteps, dialogue blips, coin/cash chime, rain ambience (Act 3), bus chime, offer fanfare. Create the AudioContext only after a user gesture; provide a mute toggle.

## Audio rules
All sound lives in `src/game/audio.ts` (`sfx` singleton, synthesized, no files). Never create an AudioContext elsewhere. It unlocks on the first pointer/key gesture, suspends when the tab is hidden, ducks ambience under dialogue, and `M` / the HUD button mute (persisted). New sounds go in as methods on `sfx` and play through the `sfx`, `ui` or `ambient` bus. Test by tapping `sfx.master` with an AnalyserNode in the browser (automation key presses don't unlock audio; use a real click).

## React UI rules (src/ui, src/index.css)
- Tokens live in `index.css` (`--ui-bg`, `--ui-accent`, ...). The accent and surface tint follow the act through `data-act` on the root. Use the `.c-*`, `.bg-surface*`, `.t-*` classes, not hard-coded hex.
- Type: Press Start 2P only via `.t-title` / `.t-display` (16px / 24px, crisp multiples of 8). Everything read is VT323 via `.t-body`, `.t-small`, `.t-label`, `.t-btn`. No Press Start below 16px.
- Icons come from `src/ui/Icon.tsx` (8x8 pixel grids). No unicode glyphs or emoji as icons.
- Panels use `Modal` (dialog role, focus, close button). Keyboard hints use `Key` / `.kbd-hint`, which hide on touch. Buttons are `.px-btn` (44px min, 48px on touch).
- No eyebrow labels above headings; put counters in the `Modal` `meta` slot.
- Verify at 390px portrait and ~640x300 landscape (iframe trick in a blank page) as well as desktop.

## Touch controls
- `src/ui/TouchControls.tsx` drives `engine.input.setVirtual()`; `TitleActions.tsx` replaces E / N on the title screen. Touch mode = coarse primary pointer, `?touch=1`, or the first real touch. `engine.touch` makes canvas prompts say `USE:` instead of `E:`.
- Portrait: pad docks under the game. Landscape: pad floats; on short phones (`max-height: 560px`) `.play-touch` reserves side gutters so the canvas sits between the clusters.
- Button size comes from `--tp` (scales with viewport width); check 360px wide for overflow.

## Chapters
1. **Act 1 – Hyderabad:** bedroom (spinning ceiling fan, study desk, open suitcases) → street with moving auto-rickshaws → US Consulate.
   - Study Desk (`E`): flashcard/typing prompt, boosts DSA.
   - Suitcase Packer (`E` at bed): 23kg × 2 weight-balance grid; pack Pressure Cooker, Spice Box, Laptop, Winter Coat without exceeding the limit.
   - Visa Interview: timed dialogue battle vs Visa Officer with a composure/pulse meter.
2. **Act 2 – Flight & Sea-Tac:** check-in counter, animated plane over ocean (palette warm → cool), baggage claim/customs unlocks ORCA Card and converts currency to `$`.
3. **Act 3 – Bellevue & Seattle:** apartment hub (roommates, stove to cook with packed Pressure Cooker to save `$`, dual-monitor desk).
   - Terminal mini-game: fix a short Python off-by-one loop bug.
   - B Line bus stop: time boarding with ORCA card.
   - Technical Interview boss room: multi-step rapid-fire DSA/system-design dialogue → "OFFER SIGNED" ending card, or retry.

## Conventions
- TypeScript strict; no `any` without a reason. Scenes share a common interface (`update(dt)`, `render(ctx)`, input handling) defined in/with the engine.
- Fixed-timestep or dt-clamped game loop; clean up listeners/audio/RAF on unmount.
- Save schema in `localStorage` is versioned under a single key; load defensively (corrupt/missing data falls back to a new game).
- Don't commit `node_modules/` or `dist/`.

## v2 "Enhanced" mode
- `src/game/version.ts`: `isV2()`, `setVersion`, `toggleVersion`, `subscribe`; key `hydsea.version`; `?v=1|2` overrides (and persists); default 2. Same save, scenes and flags in both versions, so it flips live (`V`, HUD sparkle button, title toggle).
- Every v2 effect sits behind `isV2()`; v1 draw paths stay as they were. New procedural art lives in `src/game/art2.ts` (effects: icon bubbles, `drawStudentV2`, Charminar, power lines + pigeons, pines, mist, reflections, puddles, dust shafts, glows, `SplitFlap`, cabin window) and `src/game/art3.ts` (set dressing: houses, trees, chai stall, shops, rickshaw, consulate, airport hall, carousel, Bellevue blocks, shelter, bus). In v2 each scene's `drawBackground/drawWorld` early-returns to `...V2` methods; rickshaws and the bus are drawn in `drawForeground` on the road in front of the pavement. Mockups in `design/v2-refs/` are gitignored.
- Juice: `engine.hitstop(s)`, `camera.shake`, `sfx.stamp/keys/splash/flap/thud/blipRole`. Passport ending is `src/ui/Passport.tsx` (stamps use flags `visaApproved`, `landedSeaTac` (new, set on arrival at Sea-Tac in both versions), `cookCount >= 1`, and the win).
- Dev: in `npm run dev`, `window.__hs.engine.emit({type:'custom',name:'open',data:{kind:'ending',win:true,fresh:[]}})` opens the ending.

## Skills: when to use each
Project skills are in `.claude/skills/`; `impeccable` and `ui-ux-pro-max` are installed globally. Invoke the matching skill at the start of each phase below, and say which one you are applying. They are generic guides: this file's spec wins on any conflict (raw Canvas 2D, not Phaser/PixiJS).

| Build phase | Use | For |
|---|---|---|
| 0. Planning, before any code | `game-design`, `/impeccable shape` | Core loop, energy/currency/skill economy, mini-game difficulty; plan HUD and dialogue layout |
| 1. Scaffold and `engine.ts` | `web-games`, `2d-games` | Game loop, fixed timestep, pause on tab hidden, collision, camera, sprint/walk feel |
| 2. Scenes and procedural art | `game-art`, `2d-games` | Per-act palettes, sprite/tile layout, animated props (fan, rickshaws, rain) |
| 3. Mini-games | `game-design` | SuitcasePacker weight balance, VisaInterview timer/pulse meter, CodeDebugger, boss-room pacing |
| 4. Audio | `game-audio`, `web-games` | SFX categories/priority, synthesized cues, rain ambience, unlock AudioContext on first input |
| 5. React UI (HUD, inventory, dialogue, ending card) | `/impeccable craft`, `ui-ux-pro-max` | UI only, never the canvas; retro styling, contrast, readable text |
| 6. Mobile and polish | `ui-ux-pro-max`, `/impeccable critique`, `/impeccable polish` | Touch controls, responsive container, accessibility, final visual pass |
| 7. Ship | none | `npm run build`, `vercel.json`, README |

## Definition of done
- `npm run build` passes clean.
- All three acts playable end to end, including both ending paths (offer / retry) and ending unlock persistence.
- Works with keyboard and touch.
- `vercel.json` present; `README.md` covers controls and Vercel deployment.
- **Hi-res canvas:** in v2 the backing store is 640x360 and the engine sets `ctx.setTransform(2,0,0,2,0,0)` before each render, so scene code still uses 320x180 logical units (`VIEW_W/VIEW_H`) and may use half pixels. Classic stays 320x180. `engine.syncResolution()` swaps on the fly; `fit()` fills the container in v2. `src/game/art4.ts` is the HD character rig (`drawPersonHD`, poses stand/cook/sit/read, `hb/hellipse/hline` helpers); `drawPerson` delegates to it in v2 and `PersonLook.hd` carries per-character style.
- **Painted backdrops (v2):** `src/game/backdrops.ts` loads `src/assets/scenes/*.jpg` (640x360, made from the mockups with the characters removed; the apartment is 640x265 and letterboxed). In v2 the scenes that use them (`pagedV2 = true`: India, Airport, Bellevue) are a row of fixed 320-wide screens: `WalkScene.applyPage()` snaps the camera to the screen the player is on, and `worldW` is a multiple of 320 (India 3 screens: bedroom | street | consulate; Bellevue 2: apartment | bus stop; Airport 1 per stage). Hot spots (`makeThings()`) have separate v1/v2 positions that line up with the paintings and are rebuilt when the version flips. Characters behind counters are clipped at the counter top (`behind()` in IndiaScene). `drawRickshawHD` and `drawCoffeeCartHD` are in `art4.ts`. The 2688x1512 originals sit in `images/` (gitignored); to change the art, resize a new one to 640x360 JPEG into `src/assets/scenes/`. Title, interview and ending are unchanged.
