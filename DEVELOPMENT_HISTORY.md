# Orb Sirens — Full Development History & Architecture Guide

> **Live Site:** https://0-ev3n0dd.github.io/orb-sirens/  
> **Repository:** `0-ev3n0dd/orb-sirens` (`main` branch → GitHub Pages)  
> **Current Version:** `v4.4.2` (Dec 28, 2026)  
> **Total Commits (through v2.8.0):** 38 commits over 13 days (Dec 9 – Dec 21, 2026)

---

## 1. Project Overview & Design Constraints

**Orb Sirens** is a Puzzle & Dragons-style orb-matching ecchi incremental RPG built as a **100% static, zero-build, zero-dependency** web application (plain HTML, CSS, and vanilla JS loaded via `<script>` tags).

### Standing Constraints
- **Browser-only / zero installs:** Must run directly from GitHub Pages in both desktop Chromium/Helium and mobile browsers (tested at `412×915` phone viewport), including locked-down work laptops that cannot install anything.
- **No build step or runtime bundler:** All 25 scripts under `js/` load sequentially in `index.html` using global namespaces (`OSCore`, `OS_ART`/`OSArt`, `OSLive2D`, `FX`, etc.) with manual `?v=X.Y.Z` query-string cache-busting.
- **Content policy:** All characters are **adults**, clothed in stylish/flirty fantasy pinup outfits — **never explicit**.
- **Persistence:** Client-side `localStorage` under key `orbSirens.save.v2` (with forward-compatible migrations for legacy saves, plus `orbSirens.tradeAmt` for the gem trade selector and pather settings).

---

## 2. Current Codebase & Asset Map (v2.8.0)

Total code footprint: **~9,611 lines** across `index.html`, `css/style.css`, and 25 JS modules.

### Core Files
| File | Lines | Responsibility |
| --- | ---: | --- |
| `index.html` | 169 | App shell, tab bar, modals, versioned CSS + 24 `<script>` tags |
| `css/style.css` | 1,005 | Mobile-first responsive theme, cards, modals, battle VFX gating (`html.os-offbattle`), 2:3 vertical stage framing, layered cutout + background styling |
| `js/data.js` | 103 | Core elements, initial heroine definitions, realms/floors, gear & base tables |
| `js/content.js` | 154 | Expanded v1.0+ heroines, bosses, gear sets, quests, rebirth data |
| `js/content2.js` | 102 | v2.0–v2.2 heroines (Raid/Event/Tower/World Boss/Skyfall additions) |
| `js/content3.js` | 158 | v2.6.0 Phase 2 content: 5 Sovereign Gala 5★ heroines (`solaria`, `nereia`, `sylvara`, `astrea`, `vespera`), Realm 6: Celestial Sanctum (Floors 26–30 + Boss Aurelion), 2 Mythic Gear Sets (`Seraphic Aegis`, `Eclipse Sovereign`), Spark/Gala banner config |
| `js/art.js` | 133 | `OS_ART` / `OSArt`: `heroImgSrc(id)` (`.webp` cutout), `heroBgSrc(id)` (`.jpg` bespoke stage), `portrait(hero)` (layered cutout + bg), `enemy()`, `bust()` cache-busting |
| `js/audio.js` | 132 | Procedural Web Audio synthesizer (orb ticks, combo chimes, fanfare, boss warning stinger) |
| `js/live2d.js` | 817 | Custom zero-dependency **WebGL 2D Mesh-Rigging Engine** (`OSLive2D`): 24×24 subdivided mesh deformer, independent `.l2d-bg` parallax backdrop behind transparent premultiplied-alpha WebGL `.l2d-cv` character mesh, breathing, head tilt, hair/cloth wind sway, touch/mouse parallax, elemental rim lighting, eye glint, silhouette reveal, mobile WebGL context budget/cleanup (`WEBGL_lose_context`), Canvas2D fallback |
| `js/fx.js` | 815 | Layered particle engine, elemental spell VFX, rigged full-screen Skill Ultimates (`FX.cutIn`), Boss Entrance Cinematics (`FX.bossEntrance`), combo/Fever edge glow, gacha animations |
| `js/orbs.js` | 291 | Match pattern detector (4/5/6-line, Cross, L, T, 3×3, Cluster), Pattern Chains, Skyfall buffs, Effect Orbs (Enhanced, Jammer, Poison, Bomb, Locked, Prism) |
| `js/game.js` | 1,825 | Core state `S`, save/load/migration, combat loop, orb board drag/swap, damage math, Ascension Rebirth (`S.totalSouls`, Soul Shop `S.sup`, Rebirth Milestones), Summon banners & Spark Exchange (`S.sparks`) |
| `js/meta.js` | 810 | Heroines box/roster, Team builder, interactive Status Window (`heroModal` with live rigged stage, tap dialogue, Inspect, Preview Skill, Replay Summon), Forge/Gear, Quests, Summon UI |
| `js/modes.js` | 484 | Adventure Hub, Arena, Login Rewards, Codex, shared mode runner |
| `js/raids.js` | 281 | Co-op / solo Raid bosses & exclusive drops |
| `js/worldboss.js` | 170 | Rotating World Bosses & damage tiers |
| `js/tower.js` | 140 | Endless/tiered Spire Tower |
| `js/expeditions.js` | 114 | Idle timed expeditions |
| `js/events.js` | 218 | Rotating limited-time events & event reward multipliers |
| `js/story.js` | 179 | Visual-novel style story chapters & bond dialogues |
| `js/offline.js` | 319 | Offline auto-battle simulator & Welcome-Back modal (handles Repeat farming through losses + Auto-play climb retry/fallback) |
| `js/upgrades.js` | 78 | Permanent & prestige upgrade panels |
| `js/pather-core.js` | 308 | Beam-search P&D combo solver (pattern-aware + orb-effect-aware) |
| `js/pather-worker.js` | 8 | Web Worker wrapper for off-thread solving |
| `js/pather-svg.js` | 156 | SVG overlay layer that stays visible during pointer drag |
| `js/pather.js` | 522 | Pather UI, settings, worker recovery on mobile freeze, status/debug info |
| `js/auto.js` | 120 | Auto-play executor driving the solved pather path with speed/instant/loop controls |

### Asset Inventory (151 image files)
- `assets/heroes/` — **44** transparent `560×840` (2:3) RGBA `.webp` full-body heroine cutouts
- `assets/hero-bg/` — **44** bespoke `560×840` (2:3) full-bleed `.jpg` fantasy stage backgrounds (1 unique scene per heroine)
- `assets/bg/` — **12** realm & battle stage `.jpg` backgrounds (including Realm 6 `celestial_sanctum.jpg`)
- `assets/bosses/` — **6** realm boss `.jpg` portraits (including Floor 30 `aurelion.jpg`)
- `assets/enemies/` — **22** regular enemy `.jpg` portraits
- `assets/raids/` — **16** raid boss `.jpg` portraits
- `assets/worldboss/` — **7** world boss `.jpg` portraits

---

## 3. Chronological Development History

### Era 1: Prototype & Combo Pather Foundation (`v0.1` – `v0.5.1`, Dec 9, 2026)
- **`8090e12` — `v0.1`:** Initial playable prototype. 6×5 P&D-style orb-matching combat, incremental RPG loop, 15 starter heroines (`akane`, `fern`, `hikari`, `kagura`, `lilith`, `lumi`, `marina`, `midori`, `noire`, `ondine`, `rin`, `sakura`, `shizuku`, `sunny`, `yoru`), basic `index.html` + `css/style.css` + `js/data.js`, `js/art.js`, `js/game.js`.
- **`7af7704` — `v0.2`:** Added built-in **Combo Pather** (`js/pather-core.js`, `js/pather-worker.js`, `js/pather.js`) — beam-search solver running in a Web Worker with a customizable board path overlay.
- **`e039dd2` — `v0.3`:** Pather path now stays visible while dragging with live progress/deviation highlighting; added hide-while-drag toggle (default off) and settings v2 migration.
- **`5affc3b` — `v0.4`:** Replaced canvas overlay with dedicated SVG layer (`js/pather-svg.js`) so the path stays crisp during drag; fixed premature drag termination on `lostpointercapture`; introduced `?v=` cache-busting.
- **`12b4c60`, `4059fb3`, `d88bc2c` — `v0.5` / `v0.5.1`:** Added `js/auto.js` — **Auto** button executes the solved pather path automatically, with speed/instant/timer settings, continuous Auto-play loop, hotkeys, single-row pather button layout, and cache-bust bump.

### Era 2: AAA Overhaul, Cinematic VFX & Pattern Combat (`v1.0` – `v1.2`, Dec 11–13, 2026)
- **`0de3d6a`, `505b26c` — `v1.0`:** Major expansion turning the prototype into a full gacha RPG:
  - 5 Realms with custom backgrounds (`assets/bg/`), 5 Realm Bosses (`assets/bosses/`), 22 enemies (`assets/enemies/`).
  - Leader skills, Awakenings, Gear/Forge, Evolution, Bond system, Gacha Banners with pity, Daily Quests, and initial Rebirth system.
  - Procedural Web Audio (`js/audio.js`) and desktop battle fit / compact summon cards.
- **`7972613` — `v1.1`:** **Cinematic VFX Overhaul** (`js/fx.js`) — layered particle engine, elemental spell effects, skill cut-ins, Fever mode visuals, gacha summoning theatrics, and boss badge fix.
- **`5cfeec4` — `v1.2`:** **Match Patterns & Pattern Chains** (`js/orbs.js`) — 4/5/6-line, Cross, L-shape, T-shape, 3×3 Box, and Cluster matches with distinct combat bonuses, signature VFX, pather pattern targeting, and in-game Pattern Guide.

### Era 3: Adventure Hub & Endgame Systems (`v2.0` – `v2.2.1`, Dec 14–15, 2026)
- **`261bd1c`, `f3429b7` — `v2.0`:** Added the **Adventure Hub** (`js/modes.js`) and 7 new endgame/meta systems:
  - Raids (`js/raids.js`, 16 raid bosses in `assets/raids/`), World Boss (`js/worldboss.js`, 7 world bosses in `assets/worldboss/`), Tower (`js/tower.js`), Expeditions (`js/expeditions.js`), Limited-Time Events (`js/events.js`), Story chapters (`js/story.js`), Arena, Login Calendar, and Heroine Codex.
- **`526c639`, `d01cc87` — `v2.1`:** Event reward multipliers, expanded upgrade panel (`js/upgrades.js`), and prestige upgrades.
- **`e20e553`, `34ebfbf`, `67b3621` — `v2.2` / `v2.2.1`:** Skyfall buffs, Effect Orbs (Enhanced, Jammer, Poison, Bomb, Locked), **Prism Orbs**, 5 new heroines (`js/content2.js`), pather awareness of orb effects, and auto-repeat support on Event and Adventure Hub mode results.

### Era 4: Offline Battles, Mobile Freeze Hardening & Economy Polish (`v2.3` – `v2.3.7`, Dec 15–16, 2026)
- **`8b3f6e1` — `v2.3`:** Added `js/offline.js` — offline auto-battle simulation and Welcome-Back reward modal.
- **`4a9792f`, `2fbf110` — `v2.3.1`:** Fixed Welcome-Back offline check on reopen, added hidden-tab offline credit, and preserved saved Auto-play flag when no battle is loaded.
- **`3fa6636` — `v2.3.2`:** Redraw blank orb board and run offline check automatically when a frozen mobile browser tab resumes.
- **`ddbe1d4` — `v2.3.3`:** Pather worker watchdog — if a solve takes >3s after a mobile freeze killed the worker, automatically respawns a fresh worker and falls back to main-thread solving.
- **`8e37695` — `v2.3.4`:** Unstick battle phase returning to `idle` and prevent pather/auto loops from halting on transient errors.
- **`65cbb59` — `v2.3.5`:** Keep pather status line synced after errors, normalize legacy pather flags on load, and add **Copy debug info** button in Pather Settings.
- **`32f8852` — `v2.3.6`:** Fixed startup crash on saves containing Arena/Tower daily quests that prevented the pather from binding at boot.
- **`ee98ef5` — `v2.3.7`:** Added `×10 / ×100 / ×1000 / Max` ◆ trade amount selector to `#buyGems` on the Summon screen (`localStorage` key `orbSirens.tradeAmt`).

### Era 5: Ascension Rebirth & Battle VFX Isolation (`v2.4.0` – `v2.4.1`, Dec 18–19, 2026)
- **`321f373` — `v2.4.0`:** Complete **Ascension Rebirth Overhaul**:
  - Compounding passive scaled by lifetime Souls (`S.totalSouls`, migrated from `S.souls` so spending Souls never weakens passive stats) × `1.12^rebirths` stats and `1.20^rebirths` gold.
  - Superlinear Abyss Soul gain (`abyssBest^1.35`).
  - Permanent 10-upgrade **Soul Shop** (`S.sup`) across Cap Breaks, Combat, Economy & Modes, and Momentum (Inheritance Vault).
  - 7 retroactive **Rebirth Milestones** (R1–R20, including R3 Realm Quick-Skip to Floor 25 with Abyss unlocked).
- **`6780745` — `v2.4.1`:** Isolated battle-only VFX (`fx-stage`, new battle-only `btop` canvas layer for loot/cut-in/enrage flashes, `.cutin2` banners, combo/Fever `body::before/after` edge glow, screen shake) to the Battle tab via `html.os-offbattle`, while keeping background Auto-play and Summon animations unaffected.

### Era 6: WebGL Live2D Mesh Rigging & Phase 2 Content (`v2.5.0` – `v2.6.0`, Dec 20–21, 2026)
- **`2c12a09` — `v2.5.0`:** **Phase 1 AAA Presentation Overhaul**:
  - Built custom zero-dependency **WebGL 2D Mesh-Rigging Engine** (`js/live2d.js`, `window.OSLive2D`): 24×24 subdivided mesh deformer with breathing, head tilt, touch/mouse parallax, hair/cloth wind sway, elemental rim lighting, eye glint, silhouette reveal, mobile-safe WebGL context cap/cleanup (`WEBGL_lose_context`), and Canvas2D fallback.
  - **Interactive Status Window Models** (`heroModal` in `js/meta.js`): live rigged stage, tap dialogue bubbles, Full-Art Inspect, Preview Skill, Replay Summon.
  - **Rigged Full-Screen Skill Ultimates** (`FX.cutIn`) with `Full / Fast / Off` Settings toggle (auto-paced during Auto-play, gated to Battle tab).
  - **First-Time Character Summon Cinematic** (`OSLive2D.playSummonReveal`) with silhouette tease, elemental flash, rigged entrance, sequential rarity stars, and Skip/Continue.
- **`ba76c64` — `v2.5.1`:** Fixed `js/offline.js` so offline auto-combat with Repeat ON continues farming through losses across the full away duration (awarding all win rewards), and climbing with Auto-play ON retries losses and falls back to the last cleared floor after 5 consecutive defeats.
- **`0ed1ea3`, `3a3d1ec`, `86dfa89` — `v2.6.0`:** **Phase 2 AAA Content & Summons Expansion**:
  - Replaced the 5 remaining SVG placeholder portraits (`saffron`, `perla`, `juniper`, `prisma`, `morrigan`) and added **5 brand-new adult 5★ Sovereign Gala heroines** in `js/content3.js`: **Solaria** (Fire), **Nereia** (Water), **Sylvara** (Wood), **Astrea** (Light), **Vespera** (Dark) — bringing the roster to **44 heroines** with 100% real art.
  - Overhauled Summon tab: 4 banners (**Sovereign Gala** at 6% 5★ rate, **Featured**, rotating daily **Elemental Focus**, **Standard**), **Live2D Rigged Banner Showcase**, and **50-pull Spark Exchange** (`S.sparks` Sovereign Crests).
  - **Boss Entrance Cinematics** (`FX.bossEntrance` + synth warning stinger, with CSS opacity and `ART.enemy` `.jpg` rendering fixes).
  - **Realm 6: Celestial Sanctum** (Floors 26–30, `assets/bg/celestial_sanctum.jpg`, Floor 30 Boss **Aurelion** `assets/bosses/aurelion.jpg`) + 2 Mythic Gear Sets (**Seraphic Aegis**, **Eclipse Sovereign**), keeping Rebirth/R3 backwards-compatible at Floor 25.

### Era 7: Art Style Overhaul & Decoupled Layered Backgrounds (`v2.6.1` – `v2.8.0`, Dec 21, 2026)
- **`c951bf4` — `v2.6.1` (Pilot 1):** Initial 5-heroine art style overhaul pilot for the 5 Sovereign Gala 5★s in 2:3 vertical (`560×840`) full-body standing format. Updated `js/live2d.js` and `css/style.css` for 2:3 aspect-preserving vertical stages (Status Window, Inspect, Summon Reveal, Gala Showcase) and `object-fit: cover; object-position: 50% 12%` upper-body framing on square thumbnails; added `?v=` cache-busting to hero art URLs.
- **`5914d7b` — `v2.6.2` (Pilot 2 — Style Locked):** Redrew all 5 Sovereign Gala 5★s directly against the user's reference style: crisp dark ink outlines, clean flat 2-tone Western-anime cartoon-pinup cel-shading, bold exaggerated hourglass proportions, clean solid-color outfit shapes with thick simple trim, distinct poses, and flat 1-color elemental graphic smoke on pure `#000000`. Approved by user.
- **`8afc61e` — `v2.7.0` (Full 44/44 Style Overhaul):** Redrew all **39 remaining non-Gala heroines** across 3★, 4★, and 5★ in the approved v2.6.2 style while preserving each character's hair, outfit motif, element, and personality, bringing all **44/44** heroines to unified `560×840` (2:3) full-body art.
- **`c6e7a1b` — `v2.8.0` (Decoupled Cutouts & 44 Bespoke Backgrounds):**
  - **44/44 Transparent Character Cutouts (`assets/heroes/<id>.webp`):** Stripped pure-black backdrops and flat elemental smoke walls into clean `560×840` RGBA `.webp` cutouts with outline-safe anti-aliased edges; removed legacy `assets/heroes/*.jpg`.
  - **44/44 Bespoke High-Production Backgrounds (`assets/hero-bg/<id>.jpg`):** Generated one unique `560×840` full-bleed fantasy stage scene per heroine tailored to her title, lore, and element (zero people/text).
  - **Independent Layered Rendering & Differential Parallax:** `OS_ART` / `OSArt` exposes `heroImgSrc(id)` and `heroBgSrc(id)` separately. `OSLive2D.mount()` renders a dedicated `.l2d-bg` bottom layer (`scale(1.08)` + counter-pointer motion + subtle ambient drift) beneath a transparent premultiplied-alpha WebGL character mesh (`.l2d-cv`), exposing `{ bgEl, canvas }` on the stage instance. All roster/team/banner/codex/story cards layer each cutout cleanly over her bespoke scene.

### Era 8: Presentation Overhaul (`v3.0.0`, Dec 21, 2026)
Presentation only. Damage formulas, economy and the save format are untouched (one new save field, `S.tut`, tracks the coach).
- **New files:** `css/v3.css` (loaded after `style.css`, holds every v3 visual rule), `js/icons.js` (`OSIcons`, SVG icon set), `js/stage.js` (`OSStage`, battle stage director), `js/title.js` (title, preloader, coach), `assets/fonts/`, `assets/enemies/cut/` (25 transparent enemy cutouts).
- **`OSStage` contract:** `game.js` calls it only through the guarded `ST('name', ...)` helper. It reads state and never writes it, so a stage error cannot break a battle.
- **Layout:** `#view-battle` is split into `#bLeft` (stage, team, HP) and `#bRight` (board, path tools). Phones stack them and the stage takes the spare height; 1000px and wider places them side by side.
- **Adding an enemy:** put the painting at `assets/enemies/<id>.jpg` and a transparent version at `assets/enemies/cut/<id>.webp`. A missing cutout falls back to the painting with a soft edge.
- **Music:** `OSAudio.scene('menu' | 'battle' | 'boss')`. Scores are data in `SCORES` in `js/audio.js`.
- **Placeholder note:** `astral_valkyrie`, `solar_archon` and `eclipse_seraph` are recolors of existing creatures and are worth replacing with bespoke art.

### Era 9: GPU Graphics Overhaul (`v3.1.0`, Dec 22, 2026)
Rendering only. Damage, economy and saves are untouched. Still no build step and no dependencies.
- **`js/rig.js` (`OSRig`)**: skeletal rig for all 44 heroines. The painting is the texture; nothing is redrawn. `DATA[id]` holds `j` (12 joints as x,y pairs in 560x840 art space: head, neck, waist, hip, L shoulder/elbow/hand, R shoulder/elbow/hand, L foot, R foot), `p` (weapons and props bound to a hand or body), `b` (blink cell), `e` (eye boxes) and `l` (safe arm angles).
- **`js/vfx.js` (`OSVfx`)**: 28 procedural effects in one instanced shader, element palettes (`PAL`), particle `System`, and `Post` (HDR scene, bloom, shockwaves, grading).
- **`js/gl-stage.js` (`OSGL`)**: battle stage. `OSStage` and `OSFX` route to it while `html.gl-on` is set. Party positions are in `SPOT`, per-realm looks in `C`.
- **`js/gl-board.js` (`OSBoardGL`)**: orbs, held-orb light and blasts. The 2D canvas above it only draws badges and blind clouds.
- **`js/gl-scene.js` (`OSScene`)**: every showcase scene. `OSLive2D.mount()` calls it first and returns the same instance API as before. At most 3 pooled contexts, reused rather than recreated.
- **`css/gl.css`**: loaded last; rules apply only under `gl-on`, `glb-on` or a `.gl` scene.
- **`assets/heroes/blink.webp`**: 8x6 atlas of closed-eye cells (112x64), heroines in sorted id order.
- **Fallback chain:** `?gl=0` or `localStorage['orbSirens.gl']='0'` forces the v3.0 renderer, `'1'` or `?gl=1` forces the GPU one. Otherwise software renderers are detected at start, a lost context falls back and recovers, and a device still under about 18 fps at half resolution is switched for the session.
- **Automated tests** on a machine without a GPU must use `?gl=1`, or they only exercise the fallback.
- **Folder play (`v3.1.1`, `js/local.js`):** browsers do not let WebGL read `file://` images, so the zip carries the art again as scripts in `assets/local/` (git-ignored, never requested online). Build a zip by exporting the repo, running `node tools/make-local.js <folder>` on that copy, then zipping it. Without the pack, or if any picture is refused, `OSGL.refuse()` drops to the v3.0 renderer. Always test a release both over http and by opening `index.html` from disk.
- **Art cleanup:** 16 heroine cutouts had leftover black background patches removed (halos, bows, gaps in hair). All 25 enemy cutouts were re-matted. No character was repainted.
- **Adding a heroine:** add her painting and background, then a `DATA` entry with joints and arm limits. Without an entry she still appears in showcase scenes through the older mesh deformer. Add a blink cell to the atlas for eyelids.

### Era 10: Guilds, Mythic Tier and Long-Term Progression (`v4.0.0`, Dec 22, 2026)
- **`js/content4.js`** (data only): Mythic heroines, Realms 7-8, enemies, guild sets, achievements, quests. **`js/ascend.js`** (`OSAscend`): Paragon, Constellations, Relics, Tempering, Season, Mythic Altar, Gauntlet. **`js/guild.js`** (`OSGuild`): everything in the Guild page. **`css/v4.css`** is loaded last.
- **Dual elements:** `hero.el2`. `buildTeam()` adds `el2`, `sub` (second-strike share) and `reson`. `playTurn()` builds one action per element; `teamInfo()` reports both so the path solver values both colours. Single-element heroines take exactly the old path (verified identical to v2.8 damage).
- **Permanent bonuses:** push a function to `Core.bonuses` that takes the save and returns percentages (`atk hp rcv crit critd combo boss skill lead dual gold idle xp gem ess mode time`; `time` is hundredths of a second). `XB(key)` in game.js sums and caches them; call `Core.dirty()` after changing one.
- **Hooks:** `Core.trackers` (every quest event), `Core.winHooks` (every win), `Core.onXp`, `MODES[x].onWave(B)` (awaited before each new wave), `MODES[x].entrance` (boss entrance tag), `Core.peak()` (use for unlocks, so Rebirth never re-locks a feature).
- **Save:** new fields `guild`, `myth`, `para`, `relics`, `stars`, `season`, `gaunt`, and `roster[id].mst`. Older saves gain them through `fixSave`.
- **Guild simulation:** `tick()` advances members by elapsed time (14 days at most) from `guild.t`. Weekly state resets on `M.wkey()`, daily on `M.dkey()`. Raid tiers (`rMax`) and dungeon depths (`dUnit`) are fixed ladders; Titan and war scale to measured damage (`stats.dpt`).
- **Mythic art:** `assets/heroes/m_<base>.webp` were recolours of the base painting in v4.0.0 and shared its rig; since v4.0.1 they are new art with their own `MYTHIC_RIG` entries in rig.js and their own blink cells (44-53; the atlas is 8x8). `assets/hero-bg/m_*.jpg`, `assets/guild/*.jpg`, `bosses/twilia|genesis`, six enemies and eight backgrounds are composites or regrades of existing art. Bespoke paintings can replace any of them at the same path and size.
- **CSS note:** `--a` is a registered angle (animated foil). Element pairs use `--e1` and `--e2`.

### Era 11: New Mythic Heroine Art (`v4.0.1`, Dec 22, 2026)
- **New Mythic art:** all 10 Mythic dual-element heroines got brand-new ascended 6-7 star art in the approved v2.6.2 style (crisp ink outlines, flat 2-tone cel-shading, bold hourglass proportions), each recognisably her base self with both elements' colours and motifs and a distinct full-body pose. Saved as transparent 560x840 RGBA cutouts in `assets/heroes/m_<base>.webp`.
- **Backgrounds unchanged:** no file in `assets/hero-bg/` was modified; the Mythic scenes stay exactly as they were in v4.0.0.
- **Rig and blink update:** before v4.0.1 the Mythics were recolours of their base painting and reused its rig. `js/rig.js` now defines `MYTHIC_RIG` with per-Mythic joints (`j`), blink box (`b`) and eye regions (`e`) fitted to the new art, applied on top of the inherited entry (props `p` and limb limits `l` stay inherited). Blink atlas cells 44-53 of `assets/heroes/blink.webp` were rebuilt by warping each base heroine's painted closed-eyelid patch onto the new Mythic eye positions; cells 0-43 (the 44 base heroines) are byte-identical.

### Era 12: Inventory and Equipment Overhaul (`v4.1.0`, Dec 23, 2026)
- **`js/gear.js`** (new, loads after ascend.js) owns the Forge view (`Inventory` / `Craft` sub-tabs, session-remembered in `sessionStorage['orbSirens.forgeUI']`), the heroine Gear tab (`Core.mountGearTab`, called by `heroModal(id, 'gear')` in meta.js), the heroine picker for equipping from the bag, and `Core.autoEquipTeam` (button on the Heroines screen). meta.js keeps `gearCard` (now with effective stats, Set badge, 🔒 and owner chip) but no longer holds Forge code.
- **Save (still `orbSirens.save.v2`):** optional `gear[i].locked` and `gearAutoSalvage` (-1 off, 0 Common, 1 ≤ Rare, 2 ≤ Epic; validated in `fixSave`). Nothing else changed shape.
- **`addGear(g, {manual})` in game.js:** the cap is `GEAR_CAP = 250`. Drops at or below the auto-salvage tier are salvaged for gold + Essence unless Mythic or Set gear (`manual` crafts skip this). A full bag replaces the weakest unlocked, unequipped piece if the drop is rarer, else salvages the drop. Auto events are batched into one toast; `Core.autoSalvaged` holds the session tally. New helpers: `gearEff`, `gearPower` (tempered main + 0.6 × sub + 2 × crit + 10 for set gear), `equippedMap`, `salvageEss`.
- **Stat deltas and auto-equip** use `gearBonus()` on a trial `eq`, so set bonuses are exact. The auto-equip score is ATK + 0.8 HP + 0.6 RCV + 2 Crit. Its pool is unequipped pieces plus unlocked pieces worn by heroines outside the active team, never teammates' gear.
- **Tempering (ascend.js):** `Core.temperPlan(g, n)` and `Core.temperMax(g)` sum exact per-level costs. `Core.temper(id, {back})` reopens the caller (heroine Gear tab) on close, otherwise closes and refreshes the Forge.
- **Tests:** `/workspace/orb-sirens-test/v410-test.js <url> <shot-prefix>` seeds a save and exercises every interaction at 412×915 plus a 1280×800 layout pass.

### `v4.1.1` (Dec 23, 2026): worn gear leaves the bag
- `Core.bagCount()` (game.js) counts pieces not in `equippedMap()`; `addGear` checks it against `GEAR_CAP`, and the Forge tab badge and bag counter use it. Gear stays in `S.gear` (save shape unchanged); "in the bag" just means not worn.
- Inventory status filter: `all` / `lock` / `set` show only unworn pieces; `eq` (Equipped (on heroines)) shows only worn ones, with Unequip in place of Salvage and select mode hidden.

### `v4.2.0` (Dec 26, 2026): Ascension milestones, Soul Shop and upgrades expansion
- **Milestones live in game.js** (`MILESTONES[]` with an `fx` object per milestone, exported as `Core.MILESTONES`). `msAgg(r)` multiplies the multiplier keys (stat gold soul xp ess mode off dust para cores shards guild gear skill tempS) and adds the additive ones (cap sk crit tempG tempD); `MSX(k)` reads it at the current rebirth count. `statMultAt(ts, r)`, `goldMultAt(ts, r)`, `startAfterRebirth(r, s)` and `soulGainMultOf(s)` are shared by live stats and the Rebirth preview in meta.js.
- **Restart floors** past 25 (R30 → 30, R80 → 35, R200 → 40) need that floor reached once; `S.peakFloor` (new, optional) records the best `highest` ever and is updated on save and Rebirth.
- **Resource gains** go through `Core.gainDust / gainCores / gainShards / gainMarks` (milestones × Soul Shop × Ascension Prestige × gold upgrades). Soul Exchange rewards are exact and skip the multipliers. Paragon XP from battles is scaled by `Core.paraMult()`; `Core.paraAdd(x)` adds raw XP.
- **Soul Shop (meta.js):** `SOUL_SHOP` (22 upgrades, `SUP_MAX` in game.js caps them), `EXCHANGE` (Soul sinks), `Core.renderSoulShop(host)` renders into the Rebirth panel and Hub → Ascension (`✧ Soul Shop` tab in ascend.js). Purchases only lower `S.souls`; `S.totalSouls` is never touched.
- **New math hooks:** temper per-level bonus `temperPer()` (was a fixed 8%), temper cost discount `temperDisc(kind)` (max 60%), `critFlat()`, `bossMult()` (bosses plus raid/wb/gaunt/graid/titan modes), `elemAmpMult()`, `orbAmpMult()`, `dropMult()`/`lootLuck()`, `gearStatMult()`; offline cap gains +1h per Offline Warp level.
- **upgrades.js:** new gold keys `bossdmg critdmg skillpow goldx soulgold dustgold essgold paragold loot`, new Prestige `ascension` category (`soulPrism dustPrism coreSmith paraTome temperArt shardLure capAsc bossBane`, stored in `S.pup`, `minRb: 10`). Save key is still `orbSirens.save.v2`.

### `v4.4.2` (Dec 28, 2026): grounded boss and rival scaling
- `modes.js`: new `mortalPower()` = `min(1e10, 500 * 1.48^(f-1))`, `f` = highest/peak floor clamped to 1..40.
- `guild.js`: Titan `t.e` = `min(player estimate, titanCap)` where `titanCap` = `min(1e10, mortalPower * (1 + 0.025 * guild lvl))`; `groundTitan()` clamps inflated `t.e` on the current cycle (tick, board, mates). Guild War defenders use the same baseline for HP, and ATK is capped by `scaleAtk(f) * 3`.
- `worldboss.js`: `w.est` = `min(max(estDamage, dpt), min(1e10, mortalPower))`; inflated `w.est` clamped on load; the old rule that raised `est` to `dpt` is removed.
- `raids.js`: `raidHp` returns the fixed tier baseline (removed the dpt blend capped at base x12).
- `game.js` `hitEnemy`: Titan and World Boss accumulate `B.raceDmg` (overkill included); the Titan HP is floored at 1 so it is never killed; later hits on a felled World Boss still count. `titanEnd` / WB `finish` use `max(raceDmg, hp delta)`.

### `v4.4.1` (Dec 27, 2026): the last 10 enhanced Mythic portraits
- New `assets/heroes/m_{kaede,mira,vesper,pia,tamaki,ren,saffron,perla,juniper,prisma}.webp` (560×840 RGBA, same `orb-sirens-test/v440/` pipeline: GenerateImage with style-ref + base portrait, `cut.py`, `eyes.py`, `rigs.py` + `rig_adj.json`, `mkblink441.py`).
- `rig.js`: `AWAKEN_RIG` now has all 34 unlinked heroines (cells 54–87, mythic-evo order); `artReady` is true for 44/44. Blink atlas cells 77 and 79–87 filled; every other cell is pixel-identical to v4.4.0. Tests: `orb-sirens-test/v441-test.js`.

### `v4.4.0` (Dec 27, 2026): Mythic Awakening
- New `js/mythic-evo.js` (`window.OS_MYTHIC_EVO`, loaded after content4.js): 44 entries `{ el2, title, art: 'm_<id>', linked? }`. The 10 `linked` heroines reuse their standalone Mythic's v4.0.1 art and secondary element (Nerissa is Water, so she takes Fire).
- `game.js`: `hv(id, e)` returns a cached Mythic view (el2, mythic, awakened, title, art, rig) for `roster[id].mythic`. `Core.HERO` is now a Proxy that returns the view for the player's own awakened heroines; the raw table is `Core.HERO_BASE`. statsFor ×1.35, leadOf +20%, `skillAwk` 1.25 inside skillPowMult during useSkill, buildTeam/renderTeamRow use `hv`. New helpers: `isAwake/isMythic/heroEl2/heroArtId/artReady/awakenCheck/mythicAwaken/setArtMode`, `MYTHIC_COST` = 2.5M gold / 200 / 150 / 50 Shards. fixSave drops `mythic` on native Mythics or unknown ids and normalises `artMode`.
- `meta.js`: Evolve tab Mythic Awakening panel (`#hAwaken`, requires 6★ and Lv ≥ `CAP[6]`, so cap breakers never lock it out), the `#hArt` Mythic/Classic toggle, and MYTHIC badges on cards and team slots. The 6→7 evolution reuses `C.EVO[6]`.
- `rig.js`: `AWAKEN_RIG` (24 `m_<id>` skeletons/eyes, base `l` springs, cells 54+ in mythic-evo order); the blink atlas grew from 896×512 to 896×768 (8×12 grid; cells 0–53 byte-identical). `gl-stage.js`, `gl-scene.js`, `stage.js` and `live2d.js` key rig models and party caches by `hero.rig`, so an art switch rebuilds the figure.
- Art pipeline: `orb-sirens-test/v440/` (`cut.py` rembg bria + white defringe + fit to 536×770 bottom-anchored at y 812, `eyes.py` template-matches base eyes, `rigs.py` + `rig_adj.json` hand-placed arms/feet, `mkblink.py` warps the base blink cell). Tests: `orb-sirens-test/v440-test.js`.

### `v4.3.0` (Dec 26, 2026): absurd endgame expansion
- `js/upgrades.js` rewritten: 120 DEFS in 6 tabs (battle/economy/modes/prestige/ascension/infinite; `inf` entries are uncapped and excluded from `upgCapMult`). Toolbar: qty, `OSUpg.buyAll` (cheapest-relative-first), Hide Maxed (`S.opts.upgHideMax`), Affordable (`S.opts.upgAff`), Auto-Buy Gold (`S.autoUpg`, `S.opts.autoUpgInf`; win hook + 3s tick).
- New `js/soulshop.js` (loaded before meta.js): `SOUL_SHOP` 57 entries / 6 cats incl. ∞, `SOUL_EXCHANGE` 18 items with `exchDisc`; `SUP_MAX` in game.js mirrors the maxima (∞ = 9999). Temper cap via `C.temperCapMax()` (+15 → +30), bag via `C.gearCap()` getter (`GEAR_CAP`, 250 → 750).
- `game.js`: 21 new milestones R600–R5000 (`scrit` key), exponent caps (`Math.min(r,2500)`), ~30 new effect helpers (superCrit, execMult, openMult, lifestealPct, dmgTakenMult, comboFloor, skillEchoChance, momentumMult, timeWarp, …) wired into combat, victory, drops, crafting, salvage, guild, arena, gauntlet and expeditions. fixSave adds `autoUpg`, `autoRebirth`, `fastRebirth`, `autoRebirthMode`, `autoRebirthVal` and clamps `S.sup` to `SUP_MAX`.
- `meta.js`: Fast Rebirth / Auto-Rebirth (`performRebirth`, `autoRebirthTick` on 2s + win hook; skips busy battles and open modals), `prestigeStartGold`.
- `ascend.js`: Paragon 14 stats with +1/+10/+100/Max, Auto-Spend, Respec; star/relic discounts, `constellMult`, `relicResMult`, `seasonXpMult`.
- Tests: `orb-sirens-test/v430-test.js` (R260 + R1200 saves, phone 412×915 + desktop 1280×800): 208/208 locally.

### `v4.2.1` (Dec 26, 2026): bulk-buy upgrades
- `js/upgrades.js`: `plan(u, q)` sums exact per-level costs for `q` = `1` / `10` / `100` / `max` (same rules as the Soul Shop's `shopPlan`: ×N is all-or-nothing up to the cap, Max is every affordable level). `buy(key, q)` returns levels bought; `tick()` refreshes button labels and previews as gold grows. The selection lives in `sessionStorage['orbSirens.upgQty']`.

---

## 4. Technical Notes for Future Development (Animations & Releases)

### Animation-Ready Layer Architecture (`v2.8.0+`)
Because character models (`assets/heroes/<id>.webp`) and backgrounds (`assets/hero-bg/<id>.jpg`) are now **100% decoupled**:
- `OSLive2D.mount(container, hero, opts)` returns an instance with `{ bgEl, canvas, destroy, triggerTap, setMode, setReveal, setFlash, setGlint, backend }`.
- The character canvas (`.l2d-cv`) uses transparent premultiplied-alpha WebGL (`gl.clearColor(0, 0, 0, 0)`), so future upgrades — such as multi-part skeletal/bone rigs, hair/bust/limb physics, eye-blink/lip-sync overlays, attack lunges, or dynamic foreground particle/lighting layers — can animate the character layer freely without distorting or smudging the background.
- The background layer (`.l2d-bg`) can independently run camera zooms, hit-stop shakes, dramatic color grading, or weather/ember overlays during skills and summon reveals.

### Standard Release Checklist
1. Bump `VERSION` in `js/game.js`.
2. Update `?v=X.Y.Z` on `css/style.css` and all `<script>` tags in `index.html`, plus the `title` on `.logo`.
3. Update the fallback version string in `js/art.js` and `js/live2d.js`.
4. Add a changelog entry to `README.md` (and update `DEVELOPMENT_HISTORY.md` for major milestones).
5. Syntax-check modified JS files (`node --check js/*.js`), commit and push to `main`, and verify live on `https://0-ev3n0dd.github.io/orb-sirens/` at phone viewport (`412×915`) with zero console/page/network errors.
