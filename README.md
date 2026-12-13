# Orb Sirens ♡ (v1.2)

A flirty anime orb-matching incremental RPG in the style of Puzzle & Dragons. It is pure static HTML/CSS/JS with no build step and no installs, so it runs on GitHub Pages in any modern browser, desktop or phone.

**Play:** https://0-ev3n0dd.github.io/orb-sirens/

All characters are adults. The content is suggestive at most: teasing dialogue and stylish outfits, never explicit.

## v1.2: match patterns and Pattern Chains
Shape your matches to trigger special effects. Only exact shapes count, and bigger shapes win.

| Pattern | Shape | Effect |
|---|---|---|
| ⚡ 4-Line (TPA) | 4 in a straight line | 1.5× ATK; hits up to 2 enemies; stacks with TPA awakenings |
| ➤ 5-Line (Mass Sweep) | 5 in a straight line | 1.75× ATK; Mass Attack |
| ═ 6-Row (Full Sweep) | a full horizontal row | 2.25× ATK; Mass Attack; stacks with Row Enhance |
| ✚ Cross | an exact 5-orb + | 2.5× ATK (multiplies per cross); 25% damage-reduction shield for the next enemy turn (35% for a Heal cross) |
| ⌐ L-Shape (Break) | an exact 5-orb L (3 + 3 sharing a corner) | 2× ATK; strips the target's Damage Barrier and halves the others, or clears up to 2 Jammer/Poison orbs |
| ⊤ T-Shape (Pierce) | an exact 5-orb T | 2× ATK; ignores elemental resistance; +25% crit chance |
| ▦ 3×3 Box (Void Pierce) | an exact 3×3 square | 3× ATK; that element ignores Combo Shields and Damage Barriers |
| ✸ Super Cluster | any connected 7+ (not a 3×3 box) | 2× ATK; Mass Attack |

- **Pattern Chains:** trigger 2 or more patterns in one turn, including on cascades, and team damage gets +20% per extra pattern: ×1.2 at Chain 2, ×1.4 at Chain 3, and so on. A crackling energy tether links each pattern to the last, with a PATTERN CHAIN ×N banner and rising chimes.
- **Visuals:** every pattern has its own effect:
  - 4-Line: twin lightning prongs.
  - 5-Line: a crescent wave across the arena.
  - 6-Row: a full-width beam with edge shockwaves.
  - Cross: a spinning star-cross with a hex shield over your HP bar.
  - L-Shape: a 90° blade slash and shattering barrier shards.
  - T-Shape: a hammer-slam shockwave and a laser spike.
  - 3×3 Box: a prismatic cube implosion and a void flash.
  - Super Cluster: a supernova ring.
- **Callouts and HUD:** floating callouts appear over each shape, and a pattern/chain strip sits on the board.
- **Pather:** the solver recognises every pattern and chain. A new **Target pattern** setting (Any/Auto, Cross, L, T, 5-Line, 6-Row, 3×3 Box, or Maximize Pattern Chains) tells it what to hunt for, and the prediction readout shows tags such as ✚Cross ⚡4L · Chain ×2.
- **✦ Patterns** button: opens a visual guide to every shape and how chains work.

## v1.1: cinematic VFX overhaul
- **VFX engine:** a layered, additive-blend, delta-time particle engine (board, arena, stage and overlay layers). It never blocks input, and the combo pather always stays on top while you drag.
- **Drag trail:** an elemental ribbon trail with sparks, for both manual and ⚡ Auto drags.
- **Matches:** every match detonates with a shockwave. Energy wisps fly into each matching heroine's card and pulse it. 4-orb TPAs split in two, and full rows sweep across the board.
- **Combo fever:** combo slams, an edge glow at 4+ combos, and FEVER speedlines and flames at 7+.
- **Element spells:**
  - Fire: fireball, explosion and embers.
  - Water: hydro spiral, splash and ice shards.
  - Wood: leaf cyclone and leaf slashes.
  - Light: heaven-pillar beam, star-cross flare and halo rings.
  - Dark: crescent void slash and shadow lightning.
  - Heal: ribbons and hearts.
- **Hits:** slash streaks, hit-stop, white and chromatic impact flashes, and recoil.
- **KOs:** shatter bursts, with loot motes that fly to your gold.
- **Skill cut-ins:** a full-screen anime cut-in with speedlines, an aura portrait, a metallic skill name and a lens flare. A board transformation wave follows.
- **Realm atmosphere:** Caldera embers, Onsen mist and sakura, Shrine fireflies, Spire stardust and Sanctum void wisps.
- **Bosses:** animated WARNING intros with an aura shockwave, and a persistent enrage aura.
- **Summons:** a spinning summoning circle, converging beams, cracking eggs, the occasional gold→rainbow upgrade, a bloom explosion, stardust and holo card reveals. Skip is still instant.
- **VFX Quality setting:** Ultra (default), High or Reduced, in Quests → Settings or in the pather ⚙ panel. Your choice is saved.
- **Fix:** the boss turn-counter badge no longer overlaps the boss HP bar on phones.

## v1.0 highlights
- **Art and presentation:** 5 Realm Bosses, 10 enemy types, 5 battle backgrounds and 3 new featured 5★ heroines (Tsubaki, Hana, Aurelia).
  - Dark-glass UI with foil rarity frames: silver 3★, gold 4★, prismatic 5★, ascended 6★.
  - Skill cut-ins, particles, hit-stop and screen shake.
  - Styled CRIT, WEAK, RESIST and HEAL damage numbers, escalating combo banners, and a boss WARNING intro with a phase HP bar.
  - Glossy cached orb sprites with skyfall bounce.
- **Audio:** procedural Web Audio sound effects (swap ticks, rising combo chimes, elemental hits, heals, cut-ins, boss alarm, gacha crack and fanfare) and a synth BGM. Volume and mute controls live in the top bar and in Quests → Settings.
- **Combat:**
  - Every heroine has a unique leader skill: element ATK/HP/RCV, combo thresholds, rainbow and bonus move time.
  - A helper (friend) leader slot rotates hourly.
  - Awakenings: TPA, Row Enhance, 7-Combo, Skill Boost, Time Extend and Auto-Heal.
  - Enemies telegraph their next move: Combo Shield, Damage Barrier, Enrage under 30% HP, and preemptive Jammer and Poison orbs. Matching poison orbs hurts your team.
- **Progression:**
  - 5 realms × 5 floors, the Endless Abyss and a Daily Vault material stage.
  - Leveling with star-based caps.
  - Evolution up to 6★ Ascended, using gold and elemental Essence.
  - Gear (Weapon, Armor and Charm, Common to Mythic) that drops from battles or is crafted in the Forge.
  - Bond ranks 1–10 with stat bonuses and dialogue.
- **Gacha:** Featured and Standard banners. A 10-pull guarantees 4★+, and 50 pulls guarantee a 5★ (the pity counter is visible). Summons open with an animated crystal-egg reveal you can skip.
- **Other:** daily quests, achievements, Ascension Rebirth (Soul Shards), auto-repeat, auto-fire skills during Auto-play, a rich offline summary, 3 team presets, and box sort and filter.
- **Combo pather and Auto:** the SVG path overlay stays visible while you drag. ⚡ Auto, Auto-play, speed and instant settings and the A/S hotkeys all still work. The solver accounts for TPA, rows, leader combo thresholds, combo shields and poison orbs.
- **Saves:** v0.1–v0.5 saves migrate automatically to v1.0. The old save key is kept as a backup.

## Files
- `js/data.js`, `js/content.js`: heroines, leader skills, awakenings, bond lines, realms, enemies, bosses, gear and quests.
- `js/game.js`: save and migration, board, battle engine and battle UI.
- `js/meta.js`: Realms, Heroines, Summon, Forge and Quests screens.
- `js/audio.js`, `js/fx.js`: sound and visual effects.
- `js/pather-*.js`, `js/auto.js`: combo pather (Web Worker beam search) and auto-move.
