# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Vite + React + TypeScript + Tailwind CSS, with a Canvas 2D game renderer. Static SPA deployed to Vercel. (Fixed by the project brief, in CLAUDE.md.)

## Users
A personal project, played by the author and close friends. Short single sittings on laptop (keyboard) or phone (touch), with desktop and mobile equally important. Players are likely to recognise the story: an Indian student's move from Hyderabad to the Seattle area.

## Product Purpose
"HYD → SEA: The Student's Journey" is a short pixel-art side-scroller RPG, about 10-15 minutes per full playthrough, that dramatises the journey from Hyderabad to a tech job in Bellevue/Seattle: packing, the visa interview, the flight, a rainy first weeks in the US, and a technical interview. Success is finishing the journey, feeling its humor and homesickness, and reaching (or retrying toward) the "OFFER SIGNED" ending.

## Positioning
A game built from a specific lived story (suitcase weight limits, Mom's spice box, pressure-cooker cooking, the ORCA card, the B Line bus) rather than a generic fantasy RPG. The resource economy (₹ becoming $, energy, DSA skill, network) mirrors a real student's pressures.

## Operating Context
Played in a browser tab, keyboard (WASD/arrows, E interact, I inventory, Shift sprint) or on-screen touch controls. Sessions are short and may be interrupted; progress, unlocked endings and inventory persist in localStorage. Sound is synthesized with Web Audio and starts only after a first input.

## Capabilities and Constraints
- Three acts: Hyderabad (warm saffron/amber), flight and Sea-Tac (indigo/slate), Bellevue and Seattle (cool rainy blue-grey with diagonal rain).
- HUD: currency (₹ then $), energy/stamina, DSA skill, network, day counter and chapter.
- Inventory: Passport, I-20, Mom's Spice Box, Pressure Cooker, Winter Jacket, ORCA Transit Card, LeetCode Notes.
- Overlays needed: HUD bar, inventory modal, dialogue box, ending summary card, plus mini-game UI (suitcase packer, visa interview meter, code terminal).
- All art is procedural; no external images or audio files. Story text lives in `src/data/story.json`.

## Evidence on Hand
No real photos, screenshots, logos or testimonials exist. All content is authored in-project. Do not fabricate real brand marks (US Consulate, Sea-Tac, ORCA, Metro) beyond plain text names.

## Product Principles
- Warm and personal first: the tone is humorous with an emotional undercurrent, not a parody or a corporate career tool.
- Legible at a glance: the player must read currency, energy and prompts while moving, on a phone screen.
- Same game on keyboard and touch: no feature is desktop-only.
- Short sessions: every screen should be understood in seconds, and a retry is cheap.
- Each act should feel different through palette and mood, while the UI stays consistent.

## Accessibility & Inclusion
Text must stay readable against every act palette (contrast), touch targets must be large, motion such as rain, sprint and screen effects should respect reduced-motion, and nothing should rely on color alone.
