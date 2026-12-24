# HYD → SEA: The Student's Journey

A pixel-art side-scroller about a student's trip from Hyderabad to Seattle: pack two bags, survive the visa interview, land at Sea-Tac, fix a bug, catch the B Line, and sign the offer. About 10–15 minutes. Five endings.

Vite + React + TypeScript + Tailwind. The world is drawn on a 320×180 canvas with procedural art, and every sound is synthesized (Web Audio). No image or audio files.

<p align="center">
  <img src="docs/gameplay.gif" alt="Gameplay: walking through Hyderabad, the visa interview, and fixing a bug in rainy Bellevue" width="720">
</p>

## Screenshots

<p align="center">
  <img src="docs/screenshots/01-title.jpg" alt="Title screen: HYD to SEA, the student's journey" width="420">
</p>

| Act 1: Hyderabad | Visa interview |
|---|---|
| <img src="docs/screenshots/02-hyderabad.jpg" alt="The student's bedroom with Mom by the door" width="420"> | <img src="docs/screenshots/03-visa-interview.jpg" alt="Visa interview with composure and time meters" width="420"> |

| Act 2: Flight over the Pacific | Act 3: Rainy Bellevue |
|---|---|
| <img src="docs/screenshots/04-flight.jpg" alt="Plane crossing the Pacific as the sky shifts to dusk" width="420"> | <img src="docs/screenshots/05-bellevue.jpg" alt="Bellevue apartment with rain outside the window" width="420"> |

| Fix the off-by-one bug | Technical interview boss |
|---|---|
| <img src="docs/screenshots/06-code-terminal.jpg" alt="Python terminal mini-game with a loop bug" width="420"> | <img src="docs/screenshots/07-interview.jpg" alt="Rapid-fire system design question with lives and a timer" width="420"> |

<p align="center">
  <img src="docs/screenshots/08-mobile.png" alt="Phone layout with on-screen d-pad and action buttons" width="240"><br>
  <sub>Touch controls on a phone</sub>
</p>

**Play it:** https://hyd-to-sea.vercel.app

## Play

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build
```

## Controls

| | Keyboard | Touch |
|---|---|---|
| Move | `A` `D` / arrow keys | slide pad (left / right) |
| Jump | `Space` / `W` / `↑` | Jump |
| Sprint | `Shift` (uses energy) | Run |
| Interact | `E` / `Enter` | Use |
| Inventory | `I` | Bag |
| Mute | `M` | speaker button |
| Classic / Enhanced | `V` | sparkle button |
| New game (title) | `N` | New game |

Touch controls appear on touch devices (or add `?touch=1`). In panels, number keys `1`–`4` pick answers.

### Classic vs Enhanced

Two looks, one game and one save. **Enhanced** (default) adds bobbing icon bubbles over interactables, a bespectacled student who tires below 25 energy and wears a jacket outdoors, a roommate who cooks then reads on the couch, Charminar / power-line / pigeon parallax in Hyderabad, pines, mist, puddles and wet-road reflections in Bellevue, dust shafts, a darkening Bellevue as days pass, a split-flap departure board, a cabin-window flight view, camera shake / hitstop, extra sounds, and a stamped-passport ending. **Classic** is the original v1. Switch instantly with `V`, the sparkle button in the HUD, or the toggle on the title screen; `?v=1` or `?v=2` forces one (and is remembered under `hydsea.version`).

Progress and unlocked endings save in your browser (`localStorage`).

## Deploy to Vercel

1. Push this folder to a Git repo.
2. In Vercel choose **Add New → Project**, import the repo. Vercel detects Vite; `vercel.json` already sets the build command (`npm run build`), output (`dist`) and the SPA rewrite.
3. Deploy. Or from the CLI: `npx vercel --prod`.

## Layout

- `src/game/` engine, scenes, mini-games, audio, procedural art
- `src/ui/` React HUD, dialogue, panels, touch controls
- `src/data/story.json` dialogue, items, questions

## License

[MIT](LICENSE)

Enhanced mode renders at 640x360 with detailed characters; Classic keeps the original 320x180 look.
