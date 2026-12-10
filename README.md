# Orb Sirens ♡ (v0.5)

A flirty anime-style **incremental RPG** with **Puzzle & Dragons-style orb combat**. Pure static HTML/CSS/JS — no build step, runs in any modern browser (Firefox, Chrome, mobile) straight from GitHub Pages.

**Play:** https://0-ev3n0dd.github.io/orb-sirens/

## How to play
- **Battle:** drag any orb around the 6×5 board (you have ~4.5s once you start moving). Every orb you pass swaps places. Release to clear lines of 3+.
- Matching an element makes your heroines of that element attack; ♥ orbs heal. More combos = bigger multiplier (+25% per extra combo), bigger groups hit harder.
- Element wheel: Fire > Wood > Water > Fire, Light ⇄ Dark (2× damage).
- Tap an enemy to target it. Tap a glowing heroine portrait to use her active skill.
- Each floor has 3 waves; every 5th floor ends in a boss.
- **Incremental:** gold from kills/clears, idle gold per second (also earned offline, up to 8h), hero XP/levels, gold training, global upgrades, gem summons (duplicates awaken heroines).
- Progress auto-saves to localStorage. Export/import your save in Upgrades.

## Combo Pather (v0.5)
A path solver with an overlay that draws a suggested drag route over the board (under the board: **Pather** toggle, **Solve**, **Replay**, **Settings**).
- Beam search over every start orb using the game's real match/cascade rules (runs in a Web Worker; ~30-200 ms at default depth).
- Overlay: start (S) / end (E) markers, gradient arrows, numbered steps, and a predicted result (combos, orbs per element, estimated damage/heal vs the current target).
- The path stays visible while you drag: traced steps are dimmed, the next step glows, your position gets a white ring, and straying off the path shows an orange ✕ ("Off path"). A new solution replaces it only after the board settles.
- Settings (saved in localStorage): overlay on/off, auto-solve each turn or manual Solve, search depth, max path length, diagonals, cap to move timer (+ your drag speed), goal (max combos / max team damage), prioritised element (or team elements), heal orbs include/avoid, prefer 4+ groups, prefer full-row clears, count cascades, colour, opacity, step numbers, result readout, hide path while dragging (off by default), highlight progress along the path.
- The overlay never blocks dragging, clears when you start a move and refreshes once the board settles (or a skill changes it). Skyfall is random, so it is never predicted.

## Swapping art
- Hero data lives in `js/data.js` (`HEROES` array: stats, skill, bio, look, art).
- Portraits live in `assets/heroes/<id>.jpg`. Replace a file with your own square image (same name), or point `art:` at another path.
- Set `art: null` to fall back to the generated SVG placeholder portrait.
- Enemies currently use procedural SVG blobs (`js/art.js`).

## Files
- `index.html` – layout
- `css/style.css` – styling
- `js/data.js` – elements, heroes, enemy names (edit me)
- `js/art.js` – placeholder SVG portraits/enemies
- `js/game.js` – board, combat, progression, save
- `js/pather-core.js` / `js/pather-worker.js` / `js/pather.js` – solver, worker, settings + overlay UI
