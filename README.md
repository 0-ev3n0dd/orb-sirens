# Orb Sirens ♡ (v4.4.2)

A flirty anime orb-matching incremental RPG in the style of Puzzle & Dragons. It is pure static HTML/CSS/JS with no build step and no installs, so it runs on GitHub Pages in any modern browser, desktop or phone.

**Play:** https://0-ev3n0dd.github.io/orb-sirens/

All characters are adults. The content is suggestive at most: teasing dialogue and stylish outfits, never explicit.

## v4.4.2: Bosses and rival guilds no longer scale with your Ascension power
- **Titan Siege, World Boss, Guild War and Raids** used to size rival guilds, rival hunters, milestones, defenders and boss HP from your measured damage per turn, so a 403-Rebirth team faced rival guilds scoring ~1e72. They now follow a grounded mortal curve based on world progression (highest floor, ~500 on floor 1 up to ~2.2e9 on floor 40, hard cap 1e10), with a modest guild-level factor for the Titan. Early players stay gentle because the baseline never exceeds their own measured damage.
- Saves already inflated by the old scaling are clamped as soon as they load, so the Titan standings and the World Boss leaderboard are fixed immediately.
- Titan Siege and World Boss now log every point of damage you actually deal, overkill included, so your guild still shows its true astronomical damage. The Titan can never be killed, only measured.
- Guild Raids, Guild Dungeons, Arena, Boss Gauntlet, Tower, Abyss and events were already fixed-tier and are unchanged.

## v4.4.1: Enhanced Mythic art for all 44 original heroines
- **10 new rigged Mythic portraits** for Kaede, Mira, Vesper, Pia, Tamaki, Ren, Saffron, Perla, Juniper and Prisma, each with her own skeleton, eye regions and blink cell. All 44 original heroines now show enhanced art after Mythic Awakening, and the **Art: Mythic / Classic** toggle works for every one of them.
- Hero backgrounds are unchanged. Saves are unchanged (`orbSirens.save.v2`).

## v4.4.0: Mythic Awakening for the original heroines
- **All 44 original heroines can be Mythic-Awakened in place** from her **Evolve** tab once she is **6★ at Lv 99**. Cost: **2.5M gold, 200 primary Essence, 150 secondary Essence and 50 Mythic Shards**. She keeps her level, XP, bond, gear, limit breaks and team slots.
- An awakened heroine gains a **second element** (dual strike at 60%, or 85% at 7★; Resonance ×1.4, or ×1.75 at 7★), **×1.35 all stats**, **+20% leader skill scaling**, **+25% active skill power**, a Mythic title, and the **7★ Transcendent** evolution (4M gold, 260 + 260 Essence, 80 Shards, level cap 130).
- **Enhanced Mythic art:** 24 brand-new rigged portraits, with their own skeletons and blink cells, plus the 10 heroines whose standalone Mythic forms already have v4.0.1 art. An **Art: Mythic / Classic** toggle in her modal switches the art without touching her stats. Kaede, Mira, Vesper, Pia, Tamaki, Ren, Saffron, Perla, Juniper and Prisma got their portraits in v4.4.1.
- Roster cards, team slots, the battle HUD and the heroine modal show the MYTHIC badge, dual-element pips and the Mythic title. Hero backgrounds are unchanged. Old saves load unchanged (`orbSirens.save.v2`).

## v4.3.0: The absurd endgame expansion
- **120 upgrades in 6 tabs** (⚔ Battle 29, 💰 Economy 27, 🎮 Modes 18, ✨ Prestige 16, 💎 Ascension 20, ∞ Infinite 10). New effects include Super Crits, Executioner, Opening Strike, Lifesteal, Second Wind, Overflow Fury, Skill Echo, Combo Floor, Charge Surge, damage reduction, Bounty and Combo gold, Momentum, Double Essence, craft/salvage/set-drop bonuses, Gauntlet, Arena and Guild Dungeon boosts, and ∞ upgrades with no level cap.
- **Upgrades toolbar:** ×1 / ×10 / ×100 / Max, **Buy All** (cheapest first, spread across every upgrade), **Hide Maxed**, an **All / Affordable** filter, and **Auto-Buy Gold** (unlocks at Rebirth 3 or floor 25, optionally including ∞ gold upgrades).
- **45 Rebirth milestones** up to **R5000** (21 new from R600 to R5000), with Super Crit damage among the new rewards. Exponents are capped so very high Rebirths never overflow.
- **Ascension options** (unlock at R5): **Fast Rebirth** (skips the confirm window) and **Auto-Rebirth** after a battle once a goal is met (floor, Abyss depth or Souls). It never interrupts a battle in progress or an open window.
- **Soul Shop: 57 permanent upgrades** in 6 tabs, including ∞ Infinite. Old caps are raised (Limit Break / Soul Harvest / Gear Ascension 50 and more), and there are 29 new upgrades such as **Temper Cap Breaker** (+15 → +30) and **Bag Vault Expansion** (250 → 750 pieces). It has ×1 / ×10 / ×100 / Max, Buy All and Hide Maxed.
- **Soul Exchange: 18 items** (new: Seraphic and Eclipse chests, Raid Sigils, Medals, a 4-hour Time Warp, a Feast and more), bought ×1 / ×5 / ×10 / Max, with the Soul Broker discount.
- **Paragon: 14 stats** (new: Boss damage, Super Crit damage, Stardust, Relic Cores, Souls, Skill power), spent +1 / +10 / +100 / Max, plus **Auto-Spend** and a free **Respec**.
- Old saves load unchanged (`orbSirens.save.v2`).

## v4.2.1: Bulk-buy upgrades
- The Upgrades panel has a **×1 / ×10 / ×100 / Max** selector (remembered for the session) on every tab, for gold and gem upgrades. ×10 and ×100 buy exactly that many levels (or the levels left before the cap) when you can afford them all; Max buys every level you can afford. The button shows `+n · total cost` and the row previews the result.

## v4.2.0: Ascension milestones, upgrades and Soul Shop expansion
- **24 Rebirth milestones (R1 → R500).** The original seven are unchanged; 17 new ones (R30 Astral Sovereign … R500 Omega Siren) add stat, gold and Soul multipliers, more level cap, Stardust / Relic Core / Mythic Shard / Paragon XP / Essence / Guild Mark / mode / offline boosts, crit, gear and temper power, cheaper tempering and later restart floors (30 / 35 / 40 once you have reached them). The Milestones panel has All / Unlocked / Upcoming filters and a progress bar to the next one. The Rebirth preview uses the same `C.statMultAt` / `C.goldMultAt` helpers as live stats.
- **Soul Shop overhaul.** 22 permanent upgrades in four categories (⬆ Cap Breaks, ⚔ Combat, ✦ v4 Endgame, ◆ Economy & Modes) with higher caps (Limit Break 30, Soul Harvest 30, Inheritance Vault 10 = 100% gold-upgrade retention, …), gentler cost growth, 12 new upgrades (Paragon Ascension, Temper Forge, Boss Annihilator, Elemental Convergence, Critical Surge, Orb Cascade, Stardust Harvester, Relic Core Magnet, Mythic Shard Conduit, Guild Crest Amplifier, Offline Warp, Loot Luck) and a ×1 / ×5 / Max buy selector with the exact Soul total.
- **✧ Soul Exchange.** Repeatable Soul sinks: Mythic Shards, Stardust, Relic Cores, Gems, Prismatic Essence, a Mythic Set Gear Chest and a Paragon XP Tome. Spending Souls never lowers Lifetime Souls.
- **Soul Shop in Hub → Ascension** as a fourth tab, alongside Paragon, Constellations and Relics.
- **More upgrades:** 9 new deep-endgame gold upgrades (Giant Slayer Drills, Precision Sparring, Spell Tuning, Golden Age, Soul Lantern, Stardust Sifter, Essence Refinery, Scholar’s Lamp, Treasure Maps), higher caps on Tip Jar, Maid Café, Spa Day and Whetstone, and a new **✦ Ascension** Prestige wave (unlocks at Rebirth 10) for Souls, Stardust, Relic Cores, Paragon XP, Tempering, Mythic Shards, level cap and boss damage.

## v4.1.1: Worn gear leaves the bag
- Gear a heroine is wearing no longer shows in the Inventory and no longer counts toward the 250-piece bag. Equipping frees a bag slot; unequipping puts the piece back (always allowed, even with a full bag).
- The Status filter is now All in Bag, Locked, Set Gear, or Equipped (on heroines). That last view lists worn gear with Temper, Lock and Unequip; select mode and salvage only ever touch bag items.

## v4.1.0: Inventory and equipment overhaul
- **Forge → Inventory / Craft tabs.** The Forge opens on Inventory (it remembers your last tab for the session). The bag holds **250** pieces, up from 80; when it is full, a rarer drop replaces your weakest unlocked spare piece instead of being lost.
- **Inventory:** filter by slot, rarity (Common to Mythic) and status (Unequipped, Equipped, Locked, Set Gear); sort by Power, Rarity, Temper, Slot or Newest, ascending or descending. Power counts temper, sub-stat and crit. Cards show the tempered main stat, +N, sub-stat, crit, the Set badge, 🔒 and who wears the piece.
- **Locks and bulk tools:** 🔒 any piece to protect it from every kind of salvage. Select mode lets you tap pieces, then Select All Shown, Clear, Lock/Unlock or Salvage Selected with an exact gold and Essence preview. Bulk Salvage clears unlocked spare Common, ≤ Rare, ≤ Epic or everything after a confirmation with the count and yield.
- **Auto-salvage drops** (Off / Common / ≤ Rare / ≤ Epic, saved with your game). It never touches Mythic or Set gear, or anything you craft, and reports in one short toast.
- **Equip from the bag:** pick a heroine (team first) with her current piece and the stat change shown; equipping a piece another heroine wears swaps their pieces cleanly.
- **Craft:** choose which Essence to spend and craft ×1 or ×5. The last batch is shown below.
- **Heroine Gear tab:** Auto-Equip Best and Unequip All, active set bonuses (2pc / 3pc), Temper, 🔒, Change and Unequip on each slot, and a slot picker (Available Only or Include Equipped (Swap), sorted by Best Upgrade, Rarity or Temper) that shows the exact ATK / HP / RCV / Crit change of every piece, set bonuses included.
- **Auto-Equip Team** on the Heroines screen gives all five team heroines the best free gear in team order. It never takes gear from a teammate or a locked piece.
- **Tempering:** +1, +5 and Max (as far as you can afford, up to +15), each with the exact gold and Stardust cost and a before → after stat preview. Closing it returns you to the Forge or the heroine's Gear tab.

## v4.0.1: New Mythic art
- All 10 Mythic heroines (m_astrea, m_hana, m_kagura, m_morrigan, m_nereia, m_nerissa, m_solaria, m_sylvara, m_vespera, m_yukihime) have brand-new ascended dual-element art in the approved v2.6.2 cartoon-pinup cel style, each with her own dynamic pose and both elements' colours and motifs. They are transparent 560x840 cutouts.
- Their Mythic backgrounds (`assets/hero-bg/m_*.jpg`) are unchanged.
- Each Mythic now has its own skeleton, blink box and eye regions in `js/rig.js` (`MYTHIC_RIG`), and blink atlas cells 44-53 in `assets/heroes/blink.webp` were rebuilt for the new faces. The 44 base heroines are untouched.

## v4.0.0: Guilds and Mythics
**Mythic heroines.** Ten ascended forms that start at 6★ and reach 7★, each with two elements. A Mythic strikes once per element, and matching both colours in one turn triggers Resonance (×1.4, or ×1.75 at 7★). Call them from the Mythic banner (floor 20) or pick the one you want at the Mythic Altar for 120 shards.

**Guilds** (floor 5). Join one of four or found your own.
- *Raid:* a weekly four-boss wing with shared, persistent health and endless tiers.
- *Dungeons:* four themed runs of five rooms on one health bar, with a blessing to choose between rooms and depths that never end.
- *Titan siege:* a new guild world boss every three days, ranked against nine rival guilds.
- *War:* a week-long points race against one rival guild.
- *Hall:* donations, daily orders, 12 guild upgrades, a weekly shop, members, chat and log.
- Guildmates, rivals and chat are simulated on your device. They keep contributing while you are away, and two of them fight beside you.

**Long-term progression**, all kept through Rebirth: endless Paragon levels, five Constellations (250 stars), 12 Relics, gear Tempering to +15, heroine Mastery, and a free 50-level Season every 28 days.

**Also new:** Realms 7 and 8 (floors 31 to 40) with two bosses and six enemies, the Boss Gauntlet, two guild gear sets, 16 achievements and two daily quests.

## v3.1.1: Plays from a folder
- Fixed heroines, enemies and backgrounds staying black when `index.html` is opened directly from a folder instead of a website. The downloadable zip now carries what it needs for full graphics.
- If a browser refuses the pictures for any reason, the game switches to the v3.0 look instead of showing an empty scene.

## v3.1.0: Graphics overhaul
The heroines' paintings and style are unchanged. Everything that moves, lights and explodes around them is new, and runs on the GPU.
- **Jointed heroines:** all 44 now have a skeleton (head, arms, legs, waist) plus hair and cloth that lag and settle. They breathe, blink, look toward the pointer, wind up, strike, cast, flinch, tire at low HP, cheer and collapse.
- **Battle stage:** living realm backdrops, light that spills from spells onto the party and enemies, motion trails, element-specific impacts for all five elements, dissolving defeats, camera punch and shockwaves.
- **Puzzle board:** each orb holds its element (fire churns, water sloshes, void swirls), lights the glass around it, and blasts shove its neighbours. Light orbs are gold, so they no longer read as fire.
- **Showcase scenes:** full-screen skill cinematics, silhouette-to-colour summon reveals, and animated heroines on the title, hero view, banner, story and result screens.
- **Phone raids:** the boss header and cast bar are more compact, so the party is no longer hidden behind the boss HP bar.
- **Input:** fast drags no longer skip cells on slow frames.
- **Settings:** Quests > Settings > *GPU graphics* turns all of this off. Browsers without a real GPU, and devices that stay too slow, switch to the v3.0 renderer by themselves. Reduced-motion preferences remove shake, flashes and distortion.

Balance, economy and saves are unchanged.

## v3.0.0: Presentation overhaul

- **Heroines on the battlefield:** your whole team stands on the stage using the v2.8 cutouts. They step in to attack, cast and flinch. Regular enemies are now transparent cutouts instead of circular thumbnails, and boss paintings fill the stage.
- **Readable combat:** one combo counter, rolling damage totals above each heroine, a turn total, delayed "damage taken" on health bars, and callouts that no longer overlap or run off the board. The suggested path clears while matches resolve.
- **Board feel:** redrawn orbs, sliding swaps, landing squash, match flash, optional vibration. A settled board is no longer repainted.
- **Desktop layout** (1000px and wider) with a side rail, a wide stage and a large board, plus layouts for small and landscape phones.
- **Title screen** with preloading (can be skipped in Settings), a five-step first-battle coach for new saves only, and new victory and defeat screens with a clear rank.
- **Music:** menu, battle and boss scores that switch on the beat, with reverb, ducking and a limiter. Music is on by default for players who never changed audio settings.
- **New interface styling:** bundled fonts (Anton, DM Sans, both SIL OFL), a drawn icon set, larger text and touch targets, reduced-motion support.
- **Fixes:** the Skill Cut-In Fast/Off setting was ignored; Astral Valkyrie, Solar Archon and Eclipse Seraph had no art or id, which also made 100% Codex impossible; unowned heroines showed as black boxes in the Codex; selector pills rendered blurry.
- Game balance, formulas and the save format are unchanged. Old saves load as before.

## v2.7.0: Full 44/44 Heroine Art Style Overhaul

- **All 39 remaining heroines overhauled (44/44 complete):** Every non-Gala heroine across 3★, 4★, and 5★ (core roster, raid exclusives, event exclusives, tower/world-boss exclusives, and Phase 2 additions) has been redrawn in the approved v2.6.2 style — crisp dark ink outlines, clean flat 2-tone cartoon-pinup cel-shading, bold hourglass proportions, distinct full-body standing poses, and flat 1-color 2D graphic elemental smoke silhouettes on pure `#000000` black.
- **Unified 2:3 vertical assets:** All 44 portraits in `assets/heroes/` are now `560×840` JPEGs with pure black padding so full-body Live2D stages (Status Window, Full-Art Inspect, Summon reveal, Gala showcase) display head-to-boot cleanly while square thumbnails frame the upper body.
- **Cache-busting:** Bumped asset and script cache-bust queries to `?v=2.7.0`.

## v2.6.2: Art Style Overhaul pilot redo — closer to the reference style

- **Redrawn 5 Sovereign Gala 5★ portraits:** Solaria, Nereia, Sylvara, Astrea and Vespera were redrawn directly against the reference art: crisp dark ink outlines, simple flat 2-tone cartoon-pinup cel-shading, bolder exaggerated hourglass proportions, clean solid-color outfit shapes with thick simple trim, and simple flat one-color graphic smoke silhouettes on pure black. Each heroine has her own pose, hair and palette. 2:3 full-body, adult and non-explicit.
- Framing for full-body stages and square thumbnails is unchanged from v2.6.1.

## v2.6.1: Art Style Overhaul pilot — 5 Sovereign Gala 5★ heroines

- **New full-body art (pilot):** Solaria (Fire), Nereia (Water), Sylvara (Wood), Astrea (Light) and Vespera (Dark) get new 2:3 vertical head-to-toe portraits in a bold cel-shaded ink style with stylized hourglass proportions and a flat graphic elemental aura on a pure black background. All characters are adults; outfits are non-explicit.
- **Framing:** square thumbnails (roster cards, team slots, banner chips, etc.) crop vertical art toward the face and upper body. The Status Window stage, Full-Art Inspect, First-Time Summon reveal and the Summon banner Live2D showcase show the whole figure at its correct aspect ratio, still rigged with breathing, sway, parallax and rim lighting. Square portraits are unchanged.
- **Cache-busting:** hero art URLs now carry a version query so browsers fetch the new portraits right away.

## v2.6.0: Phase 2 AAA Content & Summons expansion

- **100% Real Art + 5 New 5★ Sovereign Gala Heroines:** Added bespoke anime portraits for the 5 remaining placeholder heroines (Saffron, Perla, Juniper, Prisma, Morrigan) plus 5 brand-new adult 5★ Sovereign Gala heroines — **Solaria** (Fire), **Nereia** (Water), **Sylvara** (Wood), **Astrea** (Light), and **Vespera** (Dark) — all rigged on the WebGL Live2D engine.
- **Overhauled Summon Tab & Spark Exchange:** Expanded to 4 banners (**Sovereign Gala** at 6% 5★ rate, **Featured: Blades & Blessings**, rotating daily **Elemental Focus**, and **Standard**), added a live **WebGL Live2D Banner Showcase** with heroine selector chips and Skill Preview, added **Spark Exchange** (earn 1 Sovereign Crest per pull; trade 50 for any featured 5★), and upgraded 5★ rainbow fake-out/halo reveals.
- **Boss Entrance Cinematics:** Full-screen warning splash with hazard bars, boss portrait zoom, screen shake, and a new synth warning stinger for Realm, Abyss, Raid, and World bosses — strictly scoped to the Battle tab and respecting the Skill Cut-Ins setting.
- **Realm 6: Celestial Sanctum & 2 Mythic Gear Sets:** Added Floors 26–30 with new Celestial enemies, Floor 30 Boss **Aurelion** (*Celestial Sovereign*), and two new Mythic Gear Sets (**Seraphic Aegis** and **Eclipse Sovereign**) dropping from Realm 6 / deep Abyss and forgeable in the Forge.

## v2.5.1: offline auto battles no longer stop after one defeat

- **Repeat ON keeps farming:** offline auto battles used to end at the first loss (e.g. 15 battles in 1h 43m on Realm floor 25 at a 98% win rate). With Repeat on, a loss now just counts as a loss and the next battle retries the same stage, so the run covers the whole away time (up to the offline cap, Vault runs, Arena tickets and World Boss attempts). Wins and losses are tallied and every win pays its rewards.
- **Left on a defeat screen:** if Repeat was on and the game was closed on a defeat result, offline auto battles were skipped entirely. They now keep farming.
- **Climbing with Auto-play (Repeat off):** an uncleared floor left running now keeps progressing offline. Wins advance, a loss retries the same floor, and after 5 losses in a row the run falls back to the last cleared floor and farms it. A single battle with neither Repeat nor Auto-play still just reports its result.
- **Summary text:** losses are pluralised, and a full farm run no longer ends with "Lost a battle".

## v2.5.0: AAA Presentation Overhaul — Phase 1 (Live2D-Style Rig & Cinematics)

- **WebGL 2D Mesh-Rigging Engine (`js/live2d.js`):** Real-time 24×24 subdivided mesh deformer (`window.OSLive2D`) with smooth breathing, head tilt, touch/mouse 3D parallax, harmonic hair & cloth wind sway, elemental rim lighting, specular shimmer, eye glint, and silhouette reveal — works on every heroine portrait with mobile-safe WebGL context cleanup and a Canvas2D fallback.
- **Interactive Status Window Models:** Heroine Status Windows now feature a live rigged portrait stage with ambient elemental embers, touch/drag parallax, tap-to-interact dialogue bubbles cycling her lines, **Full-Art Inspect** mode, **Preview Skill**, and **Replay Summon**.
- **Rigged Full-Screen Skill Ultimates:** Multi-beat anime ultimate cut-ins with diagonal cinema bars, speed lines, wind-surged rigged heroine, eye glint, quote, and skill typography slam. Includes a new **Skill Cut-Ins** setting (`Full` / `Fast` / `Off`; `Full` auto-paces to `Fast` during Auto-play) and strictly respects Battle-tab visibility.
- **First-Time Summon Cinematic:** Unlocking a new heroine triggers a full-screen reveal sequence — backlit silhouette tease with rotating summoning circle, elemental breakthrough flash, live rigged entrance, sequential rarity star slam, and intro quote (with Skip & Continue, plus replayable anytime from the Status Window).

## v2.4.1: battle effects stay on the Battle tab
- Fixed battle VFX bleeding onto other tabs (Summon, Team, Quests/Rebirth, Forge, Modes) while Auto-play or a battle kept running in the background.
- The full-screen `stage` effects canvas (spells, slashes, impacts, heals, KOs) and the battle part of the `top` canvas (loot coins, cut-in bursts, enrage flash, now on its own `btop` layer) are hidden and cleared whenever the Battle tab isn't showing.
- Full-screen skill/boss cut-ins and the combo/Fever edge vignette are also suppressed off the Battle tab; screen shake on battle elements is skipped.
- Auto-play and battle progression keep running in the background; Summon gacha effects and toasts are unaffected. Effects resume normally when you return to Battle.

## v2.4.0: Ascension Rebirth overhaul

- **Compounding passive:** the Soul passive now uses **lifetime Souls** earned, so spending Souls never weakens you, and compounds per rebirth: stats ×(1 + 5% × lifetime Souls) × 1.12^rebirths, gold ×(1 + 8% × lifetime Souls) × 1.20^rebirths, times milestone multipliers.
- **Superlinear Soul gain:** Souls = floor(((highest / 5) + abyssBest^1.35 × 0.45) × Soul Harvest × milestones). Deep Abyss pushes pay off much more (Abyss 40: 70 Souls vs 21 before).
- **Soul Shop** (paid with Souls, survives Rebirth): Limit Break, Overclocked Workshop, Relic Ascension, Combo Overdrive, Arcane Reservoir, Sovereign Aura, Soul Harvest, Astral Mint, Chronicle Mastery, Inheritance Vault.
- **Rebirth Milestones** at 1, 2, 3, 5, 8, 12 and 20 rebirths: realm start skips (Floor 10 / 15 / 25 with Abyss unlocked), stat, gold, XP, Soul, Essence, Bond, mode and offline bonuses, starting skill charge and +25 level cap. Active retroactively.
- The Ascension Rebirth panel shows Souls, lifetime Souls, rebirths, current multipliers and a preview of the next rebirth.

## v2.0: the Adventure Hub (content expansion)

A new **✦ Hub** tab collects every new mode, with red dots when something is ready.

- **⚔ Raids:** 4 tiers (Abyssal Reef, Ember Coliseum, Verdant Labyrinth, Eclipse Citadel) × 4 multi-phase bosses. Normal and Savage. Mechanics are telegraphed 1–3 turns ahead on a cast bar and the boss intent badge: tankbusters (make a Cross for 🛡 DR or keep HP high), raidwides, orb checks ("clear N Wood orbs or wipe"), combo checks, blinding clouds, orb seals, combo shields, barriers, add phases (boss immune), cinematic phase transitions and a hard enrage. Savage loot (Mythic set gear + Sigils) is locked weekly per encounter (resets Monday). Sigil shop, 4 gear sets with 2/3-piece bonuses, raid heroines, titles, best-turn records and a "Savage cleared" badge.
- **☄ World Boss:** a shared daily HP pool that resets at local midnight, 3 attempts a day (+ bonus), 6–7 turn damage races, 6 personal damage milestones, medal shop, and a leaderboard of **simulated, local-only** rival hunters whose damage grows through the day. A different boss each weekday; weekends are Calamity bosses.
- **🗼 Tower of Trials:** 120 floors with per-floor modifiers (no heal orbs, 3-second moves, single-element damage, combo gates, jammer rain, halved HP, toxic floors), bosses every 10 floors and milestone rewards.
- **🧭 Expeditions:** 30 m–12 h idle missions that finish while the game is closed, with team-requirement bonuses.
- **🎉 Events:** Winter Festival, Harvest Moon Matsuri and Starfall Gala rotate weekly by real date, each with 6 stages, a currency shop and an exclusive heroine.
- **📜 Story:** 13 visual-novel chapters unlocked by realm and raid progress, plus a flirty bond story for every heroine (Bond 4).
- **Also:** 📅 7-day login calendar, 🏟 Arena vs simulated rivals, 📖 Codex with completion rewards, titles, new quests and achievements.
- **16 new heroines** (9 exclusive to raids, events, world boss and tower) and **12 new enemies**.
- v1.2 saves migrate automatically.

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

## v2.1: Event multipliers and a bigger upgrade panel
- **Event reward multiplier** (shown on the event screen, team select, and results; click the chip for a breakdown). Team bonuses add up to a +350% cap. The Festival Planner upgrade and the Grand Archive prestige then multiply that total.
  - Exclusive heroine +30%, other featured heroine +12% (×1.5 as leader, ×0.5 as helper, +15% per awakening level).
  - Event-element heroine +4% each. Featured Trio +15%. Perfect Theme +25%.
  - Boost Charm +50% (consumed only on victory). Daily streak +3% per day, up to 7 days.
  - Festival Fund shop upgrade +5% per level. Lucky Lanterns +5% event drops per level.
- **Upgrade panel:** 4 tabs (Battle, Economy, Modes, Prestige) with 25 upgrades. Prestige upgrades cost gems, survive Rebirth, and unlock after 25 floors or one rebirth.
- Saves from v2.0 migrate automatically.

## Files
- `js/data.js`, `js/content.js`: heroines, leader skills, awakenings, bond lines, realms, enemies, bosses, gear and quests.
- `js/game.js`: save and migration, board, battle engine and battle UI.
- `js/meta.js`: Realms, Heroines, Summon, Forge and Quests screens.
- `js/audio.js`, `js/fx.js`: sound and visual effects.
- `js/pather-*.js`, `js/auto.js`: combo pather (Web Worker beam search) and auto-move.

## v2.2 - Skyfall control and effect orbs

- **Skyfall buffs**: active skills (and many leaders / awakenings / upgrades) raise the chance that chosen elements fall, shown as chips with turns left under the enemy bar; new orbs spawned under a buff glow with the element tint. Capped at 60% total. Other skills cut jammer / poison / heal orbs.
- **Effect orbs** (animated overlays + clear VFX): Enhanced, Locked, Bomb, Row/Column Spark, Combo+, Charge, Heal-burst, Shield, Cleanse, Golden, plus Prism (wild) orbs. Skills can create them and skyfall can enhance new orbs.
- 5 new heroines (Saffron, Perla, Juniper, Prisma, Morrigan), new awakenings, 3 battle upgrades + 1 prestige upgrade.
- The Combo Pather and Auto understand effect orbs and prism wilds. Raid / world boss / tower checks ignore Combo+ extras and Prism orbs.
- See the in-game Codex ("Orb Effects") and Pattern Guide for numbers.

## v2.2.1

- Fix: the "Repeat" (auto-repeat) toggle now also works on event stage results, and on raid, tower, world boss and arena results. It re-enters the same stage/floor after a 3s countdown (Close cancels). Tower and world boss results gained a Replay/Retry button.

## v2.3 - Offline auto battles

- When you come back, the game simulates the auto battles that would have run while you were away, if Auto-repeat (or Auto-play) was on for the stage/mode you left running. Rewards (gold, XP, Essence, gear, event currency with event multipliers, raid sigils, medals, arena points) are added on top of the usual offline gains and shown in the Welcome Back modal.
- Battles are estimated from team power vs stage power (win rate and duration), limited by the offline cap (12h + Late-Night Shift) and by daily limits (Vault runs, Arena tickets, World Boss attempts). A lost battle ends the chain.
- New Economy upgrade: Dream Drill (+5% offline auto-battle rewards and 3% faster per level, max 10).

## v2.3.1

- Fix: the Welcome Back modal never appeared when reopening the game, and offline auto battles were never counted. The v2.3 startup saved the game before the delayed offline check ran, which reset the time-away clock and cleared the remembered auto-run. The offline check now runs after all scripts load and before that save.
- Returning to a hidden tab or a PC that slept now credits the hidden time when the battle loop was throttled.

## v2.3.2

- Fix: after returning to the game on phones, the orb board could stay blank and the welcome-back check could be missed. The board now redraws and the offline check also runs when the page is shown again or regains focus. A drawing error no longer stops the board from updating.

## v2.3.3

- Fix: after a phone froze and resumed the game, the pather, Solve, Auto and Auto-play could get stuck because the solver worker was gone and its answer never came back. A solve that takes over 3 seconds now retries on a new worker, then on the main thread, and returning to the game re-solves and redraws the path.

## v2.3.4

- Fix: the pather, Solve, Auto and Auto-play could stop working if the battle phase stayed stuck or a pather error interrupted its update loop. A stuck phase now returns to idle, Solve can unstick it, errors no longer stop the pather or Auto updates, and the Pather button and status line stay in sync.

## v2.3.6

- Fix: saves whose daily quests include Arena or Tower quests crashed the game during startup, before the pather could connect to the game. The Pather button could say ON while the status line said "Overlay is off", no path was drawn, and Solve, Auto and Auto-play did nothing. Startup no longer crashes on those quests, and the pather now always connects to the game.

## v2.3.5

- Fix: the pather status line could keep saying "Overlay is off" while Pather was ON if updating that line hit an error. The status line now always updates, old pather settings are normalized on load, and Solve turns the overlay on and solves. Pather Settings has a new Copy debug info button.

## v2.3.7

- The gold → gems trade on the Summon screen now has a ×10 ◆ / ×100 ◆ / ×1000 ◆ / Max selector. The trade button shows the gold cost and gems for the selected amount, Max trades as many as your gold allows, options you can't afford are dimmed but still selectable, and your choice is remembered.
