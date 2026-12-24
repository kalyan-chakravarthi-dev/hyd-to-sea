# HYD → SEA: The Student's Journey

A pixel-art side-scroller about a student's trip from Hyderabad to Seattle: pack two bags, survive the visa interview, land at Sea-Tac, fix a bug, catch the B Line, and sign the offer. About 10–15 minutes. Five endings.

Vite + React + TypeScript + Tailwind. The world is drawn on a 320×180 canvas with procedural art, and every sound is synthesized (Web Audio). No image or audio files.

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
| New game (title) | `N` | New game |

Touch controls appear on touch devices (or add `?touch=1`). In panels, number keys `1`–`4` pick answers.

Progress and unlocked endings save in your browser (`localStorage`).

## Deploy to Vercel

1. Push this folder to a Git repo.
2. In Vercel choose **Add New → Project**, import the repo. Vercel detects Vite; `vercel.json` already sets the build command (`npm run build`), output (`dist`) and the SPA rewrite.
3. Deploy. Or from the CLI: `npx vercel --prod`.

## Layout

- `src/game/` engine, scenes, mini-games, audio, procedural art
- `src/ui/` React HUD, dialogue, panels, touch controls
- `src/data/story.json` dialogue, items, questions
