# Release Log — Sprout's Loft (`Sprout-Studio`)

> **Project Status:** Developing (`v0.x-dev` baseline — official launch will be **`v1.0`**)  
> **Language Policy:** **English-only** for all game content, release notes, and public announcements.  
> **Package Path:** `animation-2d/packages/game/`

---

## Maintenance Rules (Auto-Logging Policy)

1. **Always Log Completed Work:** After every completed code upgrade, UI/UX pass, or feature batch, automatically record concrete changes under the active milestone below using `### Improved` and `### Added` bullet points written in **English**.
2. **State Truth Only:** Only log features, fixes, and visuals actually implemented and verified in the codebase. Never mark `upcoming` roadmap items as shipped until they are built.
3. **Preserve 3 Status Tiers:** Keep `dev-baseline`, `launching`, and `upcoming` cleanly separated so `release-announcer` can compare the launching build against the `v0.x-dev` trailer baseline and tease future updates accurately.

---

## [Unreleased]

---

## [0.9.1] — 2026-12-10
### Added
- **10 New Campaign Levels (Levels 13–22, Sawtooth Pacing):** Extended `src/data/levels.ts` with two 5-level sawtooth clusters (2 fast-paced -> 1 standard -> 1 challenge -> 1 four-color combo burst) featuring 18–28 moves, `1.0 : 1.45 : 1.9` star threshold scaling, pure English titles/subtitles, and milestone chests at Levels 15 and 20 on `LevelSelectScreen`.

### Improved
- **Dynamic Level Map Margin Props:** Updated `LevelSelectScreen.tsx` to generate margin decor props dynamically across `PATH_H` alongside the dynamic `LEVELS.length` zig-zag SVG path and scroll height.
- **English-Only `i18n.ts` Standardization:** Replaced remaining legacy `TRANSLATIONS.vi` / `GEM_NAMES` Vietnamese entries and `Sprout Match` title references with `EN_TRANSLATIONS` so all translation keys resolve to pure English `Sprout's Loft` copy.
- **Mobile UI/UX & Capacitor Verification:** Verified the vertical zig-zag stepping-stone `LevelSelectScreen`, compact Match-3 HUD (~75% board focus with circular Sprout `%` skill button and icon-only bottom boosters), `16px` instant-swipe board threshold, `44x44px` minimum hitboxes, flat `rgba(45, 28, 16, 0.55)` modal scrims, `env(safe-area-inset-*)` padding, and `@capacitor/app` back-button/BGM lifecycle handling.

---

## `[dev-baseline]` v0.x-dev — In Development Baseline

- **Status:** `dev-baseline` (Pre-launch working prototype)
- **Git Reference:** Commit `1a9771c` (`fix: sync latest layout edits for APK build`) + current pre-v1.0 working tree (`2026-12-09`)
- **Baseline Media References (for Before vs. After comparison):**
  - **Trailer Video:** `animation-2d/video-studio/out/sprout-match-trailer_3.mp4`
  - **Trailer Remotion Source:** `animation-2d/video-studio/src/compositions/SproutMatchTrailer.tsx`
  - **Recorded Loft Gameplay Clip:** `animation-2d/public/real-gameplay-home.mp4`
  - **Recorded Match-3 Gameplay Clip:** `animation-2d/public/real-gameplay-match3.mp4`
  - **Marketing Demo Short:** `release/marketing/youtube-short-demo.mp4`

### Baseline Capabilities (`v0.x-dev`)
- **2-Plane Cozy Loft (`Sprout's Loft`):** Interactive 2-plane room (`LoftRoomScene`: 42% wall / 58% wood floor) with drag-and-drop Decorate mode, 12 starter & shop decor items (5 wall, 7 floor), Cozy Score (`300` goal), and Cozy Loft Milestones.
- **Cozy Match-3 Puzzle Mode:** 12 handcrafted campaign levels (including 3 interactive tutorial stages for basics, special power-ups, and moss clearing) plus Endless Mode, special combos (Sunbeam Stripers, 3×3 Acorn Bombs, Rainbow Prism), and ?demo=1 preview support.
- **Woodland Critters & Care Sanctuary:** 8 collectible critters (`Sprout` / `momo`, `pip`, `bubu`, `kiko`, `lumi`, `sora`, `puff`, `toto`) with unique Match-3 board skills, Sanctuary petting/feeding, Bond XP/levels, and expressive reactions.
- **Audio & Cozy Atmosphere:** 5 procedural BGM tracks (`Music Box Nap`, `Sunbeam Loft`, `Rainy Window`, `Acorn Waltz`, `Starlight Lullaby`) with Mini Music Player, Music Box modal, and background audio pause handling.
- **Progression, Offline Save & Distribution:** In-game Shop (decor, 5 backdrops, accessories, critter eggs), Daily Quests, Chests, Login Streak, Achievements, Flying Rewards overlay, local `.json` account backup/restore, PWA (`vite-plugin-pwa`), and Capacitor Android APK pipeline.
- **Pre-Launch Gap Note:** Source still carries legacy `vi`/`en` bilingual strings and `Sprout Match` metadata; slated for English-only standardization and UI/UX polish before `v1.0` launch.

---

## `[launching]` v1.0 — Official Launch Release (Target)

- **Status:** `launching` (v1.0 Mobile UI/UX & Android Polish Complete — Ready for Final Release Prep)
- **Comparison Target:** `v0.x-dev` (`animation-2d/video-studio/out/sprout-match-trailer_3.mp4`)

### Improved
- **English-Only Standardization:** Removed the Vietnamese/English language toggle from Account & Settings, locked default and normalized saves to `en`, updated HTML/PWA metadata (`Sprout's Loft`), and replaced remaining hardcoded Vietnamese strings (`LoginStreakModal`, `SanctuaryScreen`, `Match3Screen`) with pure English copy.
- **Compact Match-3 Mobile Layout (~75% Board Focus):** Compressed the top HUD into a single row (`Moves`, `Objectives`, `Pause`) with a slim star progress bar beneath, removed the in-game `Quests` toggle and large above-board companion card, removed fixed empty spacers above the board, and moved combo popups (`Nice!`, `Purrfect!`) directly to the center of the board.
- **Minimalist Bottom Booster & Skill Bar:** Replaced multi-word booster cards with compact icon-only buttons carrying corner quantity/cost badges, paired with a circular Sprout Avatar skill button featuring a live `%` SVG charge ring and glow/bounce ready state in the bottom-right thumb zone.
- **Instant Swipe & Touch Targets:** Reduced Match-3 swipe threshold to `16px` at the board grid level for instant drag-swap response without waiting for `touchend`, enforced `touch-action: none` on the board, `user-select: none` and `-webkit-tap-highlight-color: transparent` globally, and expanded small icon controls (`X` close buttons, `MiniMusicPlayer`, `Pause`, `Sound`, `Settings`) to `44x44px` minimum hitboxes.
- **60fps Modal Rendering & Android Hardware Polish:** Replaced heavy modal backdrop layers with flat `rgba(45, 28, 16, 0.55)` (`0` blur), applied `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` across headers and bottom docks, and added `android.permission.VIBRATE` with tuned haptic feedback (`10ms` swap, `25ms` combo/Acorn Bomb, victory pattern) toggleable in Settings.

### Added
- **Vertical Stepping-Stone Level Map:** Redesigned `LevelSelectScreen` from a static grid into a bottom-to-top (`01` → `12`) zig-zag SVG stepping-stone path (`stroke-dasharray` `#4A2E1B` on `#FFF8E7` with soft beige trail and sparse lightweight margin SVGs), hiding the 5-tab dock, showing `Back to Loft` + Stars/Coins header, and adding a `Chapter 1: Sunlit Loft` switcher (`◀` / `▶`) with Chapter 2 preview.
- **Map Progression States & One-Handed Ergonomics:** Added 3 distinct node states (completed with 1–3 stars & green checkmark, active level scaled `1.2x` with glow ring & bouncing Sprout avatar, locked with padlock), Level 5 & Level 10 Milestone Chest branches, auto-scroll to current level, pinned `CONTINUE • LEVEL XX` bottom CTA, and a slide-up **Bottom Sheet** preview (`Objectives`, `Best Record`, `Replay`) when tapping completed levels.
- **Tap-to-Skip Bonus Time:** Hidden the bottom booster bar during `Sprout Bonus Time!` and added a full-screen & bottom `"Tap anywhere to skip"` action to fast-convert remaining moves into bonus points and coins.
- **Capacitor Android Lifecycle & Back Button Handling:** Wired `@capacitor/app` `backButton` navigation (closes open modals → toggles Match-3 Pause → returns to Loft → double-tap to exit with `"Press back again to exit"` toast) and direct `@capacitor/app` `appStateChange` + `visibilitychange` listeners for automatic BGM pause/resume.

---

## `[upcoming]` Post-Launch Roadmap (In Development / Coming Soon)

- **Status:** `upcoming` (**In Development / Coming Soon** — NOT included in `v1.0`)

### Planned for `v1.1` (Post-Launch Cozy Expansion)
- *In Development / Coming Soon:* Additional seasonal loft furniture & wall decor pieces to expand Cozy Loft customization beyond the initial 12 items.
- *In Development / Coming Soon:* Extra handcrafted Match-3 levels & fresh puzzle mechanics beyond Chapter 1 (Levels 1–12).

### Planned for `v1.5` (Future Milestone)
- *In Development / Coming Soon:* Expanded interactive loft animations and cozy seasonal room events for Sprout and the woodland critters.
