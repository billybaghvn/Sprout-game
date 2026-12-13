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

## [0.9.5] — 2026-12-13
### Added
- **Game Feel & 60fps Animation Overhaul — Wave 3 / v0.9.5 (`src/components/Match3Screen.tsx`, `src/index.css`, `src/data/i18n.ts`):** (1) **Objective flyers → HUD:** collected gem/moss/special tokens now fly from the cleared cell to the exact HUD objective chip (`transform: translate3d` scale + `opacity`, ~520ms) under a hard pool cap of **8 concurrent flyers** (extras dropped on mega combos, state auto-cleaned on animation end); on landing the chip bounces (`scale 1.22 → 1`, 340ms) and newly completed goals show a fixed `[Goal] cleared!` pill that fades after ~900ms. (2) **Onomatopoeia & combo stickers:** bold-outlined elastic words spawn near the blast centre (or board centre for cascades ≥ 2) — `Pop!/Crunch!/Bloom!` for 4+ matches/specials, `Cozy! ×2 → Sweet! ×3 → Sproutastic! ×4+` for cascade steps — capped at 2 on-screen stickers with offset placement so words never stack. (3) **Pet skill beams:** casting at 100% now fires 3–5 light beams from the skill button (pet) to the exact cells about to explode/convert (~320ms, `transform` + `opacity`) before the blast is applied, and the full-board dim overlay is replaced by a compact corner cast card. (4) **Board-edge mascot:** a compact `<CritterPuppet interactive={false}>` peeks at the top-right rim of the board frame (outside the grid, no 390px overflow) and hops/reacts for ~700ms on cascade ≥ 2, skill cast, or goal completion. (5) **Victory rhythm:** the `Grove Cleared!` card counts the score `0 → finalScore` over ~500ms via `requestAnimationFrame` (instant under `prefers-reduced-motion`) and stars slam in sequentially (`scale 1.55 → 1`, ~160ms apart). All floating layers are `pointer-events: none` (16px instant swipe never blocked), animate only `transform`/`opacity`, respect `prefers-reduced-motion`, and render clearly in both Daylight `[data-theme="light"]` and Cozy Night `[data-theme="dark"]`; all new strings go through `EN_TRANSLATIONS`. Verified by real-touch playtest (`playwright-core` + system Chrome, 390×844 touch, both themes): objective flyers/pulse, onomatopoeia/combo words (`Pop!`, `Cozy! ×2`, `Sweet! ×3`), skill beams, edge-mascot non-overlap, no horizontal overflow, `Grove Cleared!` victory with count-up score — 0 console errors, 0 `AudioContext` warnings, 0 nested buttons; `tsc --noEmit` and `npm run build:capacitor` exit 0.

- **Special-Tile Silhouettes + Void Boards — Wave 2 (`src/components/Match3Screen.tsx`, `src/index.css`, `src/data/levels.ts`):** The three special families now render as distinct, 0.2s-readable SVG silhouettes over their base gem instead of the thin white-ring treatment: **Sunbeam Striper** (`row`/`col`) gets a glowing cream capsule bar with orange double-headed arrows (`<->` for rows, `<|>` for columns) and a yellow core; **Acorn Bomb** (`bomb`) gets an orange acorn body with acorn-cap arcs, a cream halo ring (high contrast on Cozy Night) and a pulsing fuse spark (`transform: scale` + `opacity` keyframes); **Rainbow** (`rainbow`) gets a slowly rotating four-leaf multicolour clover badge (`transform: rotate` keyframes). All fills keep the `#4A2E1B` ink outline and the underlying gem colour, so colour-matching rules/snippets are unchanged, readable in both Daylight `[data-theme="light"]` and Cozy Night `[data-theme="dark"]`, and only `transform`/`opacity` are animated (60fps budget, `prefers-reduced-motion` respected).
- **Missing-Corner / Pillar Board Layouts — `voidCells` (Wave 2):** `LevelConfigWithVoidCells` adds an optional `voidCells?: [number, number][]` field, applied to 7 campaign levels from Level 4 up (Levels 1-3 FTUE untouched): Level 4 + Level 8 + Level 12 octagon corners `[0,0],[0,6],[6,0],[6,6]`; Level 6 + Level 10 waist `[3,0],[3,6]`; Level 17 centre pillar `[3,3]`; Level 20 double waist `[2,0],[2,6],[4,0],[4,6]`. In `Match3Screen` void cells are stored as inert `rainbow`-sentinel blockers (so `findMatches` can never cross them), rendered with no grid background (`opacity: 0; pointer-events: none`, `data-void="1"`, `disabled`), excluded from swipe/click/boosters, and gravity settles **each column segment independently** — tiles above a void jump/fall straight through it and fresh gems refill both sides, so the column below a void can never stay empty. Init (0 pre-matches + >=1 valid move), `findValidMoveVoid` hints, shuffle, Pre-Level / Cozy Lanterns special spawns, companion-skill and booster blasts all skip void cells, and the DEV `window.render_game_to_text()` hook encodes void cells as `"void"`. Verified by real-touch playtest (390x844 touch, Level 8 with Sunbeam + Bomb pre-boosters enabled): void grid present, 3 CDP touch-drag swipes via `validMoves` (moves 24 -> 21), 0 empty cells after cascades, 0 console errors / 0 AudioContext or nesting warnings, screenshots checked in both themes; `npx tsc --noEmit` and `npm run build:capacitor` both exit 0. Note: the referenced `web-playtest` skill folder does not exist in this workspace (`.agents/skills` / `.agent/skills`), so verification used `playwright-core` + system Chrome instead.
- **Shared Pre-Level Prep Modal — Wave 1 (`src/components/PreLevelModal.tsx`, `src/App.tsx`, `src/components/LevelSelectScreen.tsx`, `src/components/Match3Screen.tsx`, `src/utils/storage.ts`, `src/data/i18n.ts`, `src/index.css`):** A single prep modal now opens from the Loft Play button, the level map nodes (replacing the completed-level preview bottom sheet), and the match-3 end screen (Next Level / Replay / Try Again). It shows the level number, difficulty, earned stars on replay, a Cozy Lanterns badge when `winStreak > 0`, goals and move count, a critter picker with a **Recommended Pick** badge computed by the pure `getRecommendedCritter(level, unlockedCritterIds)` helper (never recommends locked critters; locked critters are dimmed with a lock icon and disabled), the selected critter's skill description line, and three pre-level booster toggles (Sunbeam / Bomb / +3 Moves) showing inventory counts — tapping a booster at 0 owned quick-buys it with Dew Coins when affordable, then auto-enables it. First-time Level 1 (FTUE, `clearedCount === 0`) still skips the modal and enters directly; on Android, hardware back while the modal is open only closes the modal.
- **Safe Pre-Level Booster Consumption (`src/utils/storage.ts`, `src/components/Match3Screen.tsx`):** `PlayerSaveData` gains an optional `preLevelBoosters` inventory (merged in via declaration merging, default `{sunbeam: 1, bomb: 1, extraMoves: 1}`) normalized in the shared save path used by both localStorage load and Restore-JSON import; legacy saves without the field are upgraded in place, and in-game Pop/Cross/Shuffle boosters are untouched. Selected boosters are only deducted from inventory exactly once at the first valid swap (returning early before any valid swipe therefore refunds everything): `+3 Moves` is added at board init, and Sunbeam (`row`/`col`) / Bomb tiles are spawned after board generation on cells that avoid moss, tutorial-guide cells, existing specials, and each other. Each modal confirm carries a `sessionId`, so Next Level / Replay from the end screen always starts a fresh pre-level session instead of reusing the previous board (and internal resets after consumption no longer re-grant the +3 moves or special tiles). `npx tsc --noEmit` and `npm run build:capacitor` both exit 0; dev server smoke-checked over HTTP (200).
- **Đợt 4/5 Web Audio v0.9.5 — SFX foley chất liệu, Pentatonic cascade, bassline BGM, SFX HUD/sao (`src/utils/audio.ts`, `src/components/Match3Screen.tsx`):** (1) `playMatch(comboStep, gemType?)` ánh xạ combo 1→8+ lên thang Pentatonic C5–E6 + lớp foley 60–110ms theo nhóm chất liệu (Acorn/Wood, Honey/Water/Dew, Leaf/Sprout/Moss, Berry/Flower/mặc định); (2) lớp bassline trầm ấm (triangle ~65Hz–110Hz, 0.75s) chạy đồng bộ vòng lặp BGM hiện có, tắt sạch khi chuyển bài/mute/ẩn app; (3) SFX hạt chạm chip HUD (~50ms chime, throttle ~60ms) khi flying objective token landing; (4) SFX sao đập xuống (`playStarImpact`) trên màn `Grove Cleared!` khi mỗi sao slam in. Giữ nguyên gesture gate trên Web, cơ chế chống audio catch-up (`nextNoteTime < currentTime - 0.15` reset), hủy scheduler/suspend khi `!isActive`/`hidden`, 100% Web Audio API thuần, kiểm soát gain để tránh rè/clipping. Không sửa UI hay `storage.ts`. Verified by real-touch playtest (`playwright-core` + system Chrome, 390×844): 0 `AudioContext` warnings at load, `audioCtx.state === 'running'` after gesture, vuốt 3 nước thật, test `visibilitychange` hidden → visible, 0 console errors; `npx tsc --noEmit` and `npm run build:capacitor` both exit 0.

---

## [0.9.23] — 2026-12-13
### Improved
- **Android Backup via System Share Sheet (`src/components/AccountModal.tsx`, `src/data/i18n.ts`):** On Capacitor/Android WebView, when `.json` file sharing (`navigator.canShare({files})`) is unsupported, the backup flow now falls back to `navigator.share({title: "Sprout's Loft Backup", text: jsonString})` to open the Android system share sheet (Drive / Files / Notes), and only falls back to clipboard copy (`copyBackupCode`) when the user cancels or the device does not support sharing. The primary button on native/Android is now labeled **Share / Export Backup** (`shareExportBackupBtn`) to clearly distinguish it from the **Copy Backup Code** button below.
- **Compact Cozy MAX Label (`src/components/HomeScreen.tsx`):** When the Loft Cozy score reaches or exceeds the goal (`310 >= 300`), the HUD now displays `310 · MAX` instead of `310 / 300` for a cleaner at-cap readout.

---

## [0.9.22] — 2026-12-13
### Fixed
- **Mobile Playtest QA — invalid nested `<button>` fixed (`src/components/Match3Screen.tsx`, `src/components/CritterPuppet.tsx`):** The console flagged `In HTML, %s cannot be a descendant of <%s>` / `<%s> cannot contain a nested %s` (`button <button>`): the skill button (line ~2090, `data-testid="acorn-bomb-btn"`) wrapped `CritterPuppet`'s inner `motion.button`. Added an optional `interactive?: boolean` prop (default `true`) to `CritterPuppet`; when `interactive={false}` it renders a `motion.div` shell with identical mascot animation/classes (no `type`/`disabled`/`onClick`/`whileTap`), and the companion skill button now passes `interactive={false}`. Verified by real-touch playtest (390x844, touch) via `window.render_game_to_text()` + CDP touch swipes: 0 console errors, 0 nested-button warnings, `acorn-bomb-btn` contains no nested `<button>`, and a real tap on the fully-charged skill (100%, `disabled=false`) casts successfully (charge 9 -> 0, board blast, level won).
- **Zero `AudioContext` autoplay warnings on page load (`src/utils/audio.ts`):** Gated `AudioContext` creation/resume behind the first user gesture (`pointerdown` / `touchstart` / `keydown` / `click`, capture phase) on Web, so opening the page emits no `The AudioContext was not allowed to start` warnings. `initContext()` returns `null` while locked (BGM/SFX safely no-op), `tryAutoStartMusic()` defers without touching the context, and the first gesture creates/resumes the context (including the `interrupted` state), flushes the pending BGM start, and preloads SFX. Native Capacitor WebViews are exempt (gesture requirement disabled in `MainActivity`). Verified by real-touch playtest: 0 `AudioContext` warnings at load and after interaction.

---

## [0.9.3] — 2026-12-11
### Added
- **Acoustic Remaster BGM Suite & Warm Tactile SFX (`public/audio/bgm/`, `public/audio/sfx/`, `animation-2d/scripts/compose-bgm.mjs`, `animation-2d/scripts/build-signature-sfx.mjs`):**
  - Added `--target game-music-box` in `animation-2d/scripts/compose-bgm.mjs` to remaster all 5 original `Sprout's Music Box` compositions (100% preserving original melodies, chord progressions, BPMs, and 3/4 waltz meter) using physical-shaping acoustic instruments (Felt Piano, Wooden Marimba/Kalimba, Nylon Guitar, Pizzicato, Warm Upright Bass with 120–280 Hz harmonics), seeded micro-timing/velocity humanization, 0.62s warm room reverb with seamless tail-wrapping, deep-filtered rain (`lowpass <= 1800 Hz`, `-27 dB`) on `rainy-window.mp3`, and FFmpeg `-18 LUFS` / `112k` MP3 mastering (`~2.75 MB` total).
  - Added `--target game` (with `--only` filtering) in `animation-2d/scripts/build-signature-sfx.mjs` and generated 8 warm, `-17 dBFS` active-RMS tactile MP3 SFX (`sfx-ui-tap.mp3`, `sfx-sheet-open.mp3`, `sfx-tile-swap.mp3`, `sfx-tile-invalid.mp3`, `sfx-match-pop.mp3`, `sfx-special-trigger.mp3`, plus warmed wooden marimba/kalimba/felt-piano `sfx-level-win.mp3` and `sfx-level-fail.mp3`).

### Improved
- **Web Audio MP3 Engine, Soft Gameplay Ducking & Zero-Latency SFX (`src/utils/audio.ts`, `src/App.tsx`, `src/components/MiniMusicPlayer.tsx`, `src/components/LevelSelectScreen.tsx`):**
  - Upgraded `SoundEngine` to decode and play the 5 BGM MP3s via `AudioBufferSourceNode` using `${import.meta.env.BASE_URL}audio/bgm/<slug>.mp3` for Capacitor APK & Web compatibility, preserving all `Sprout's Music Box` features (Play/Pause, track switching, real-time seek bar & duration, Shuffle, Repeat One, Auto-Next Track, and volume slider).
  - Added `setGameplayDuck(active: boolean)` with a smooth `350ms` gain ramp (`0.8x` on `Match3Screen`, `1.0x` outside) without forcing track changes.
  - Preloaded and decoded all 8 SFX into `AudioBuffer` for zero-latency playback with pentatonic `playbackRate` combo scaling (`[1.0, 1.122, 1.26, 1.414, 1.498]`) on `playMatch` and safe synth fallbacks before decode; wired `playSheetOpen()` to Bottom Sheet and Music Box triggers while preserving Capacitor `appStateChange` / `visibilitychange` Auto-Pause & resume.

---

## [0.9.21] — 2026-12-11
### Fixed
- **Audio Catch-up Burst on App Switch (`src/utils/audio.ts`):** Reset `nextStepTime = ctx.currentTime + 0.05` inside `startBgm()` whenever `nextStepTime < ctx.currentTime - 0.15`, cancelled the scheduler interval and ramped bus gains to `0` (`0.02s`) before `ctx.suspend()` on `appStateChange`/`visibilitychange`, and waited for `ctx.resume()` to resolve before restarting BGM on foreground return.
- **Android APK Backup & Multitasking App Name (`src/components/AccountModal.tsx`, `src/data/i18n.ts`, `android/app/src/main/res/values/strings.xml`):** Updated `app_name` and `title_activity_main` to `Sprout's Loft`; replaced fake download success toasts on Android/Capacitor WebView with native `navigator.share` (file share when supported) or clipboard copy (`Copy Backup Code` with textarea fallback) plus honest status feedback and an inline **Paste JSON Backup Code** restore flow validated through `parseAndValidateBackupFile`.

### Improved
- **Star Thresholds & Meter Payoff (`src/data/levels.ts`, `src/components/Match3Screen.tsx`, `src/utils/audio.ts`):** Rebalanced `starThresholds` across Levels 1–22 (~35% / ~68% / 100%, scaling 4,500–6,500 for Lv 1–5, 9,000–11,500 for Lv 6–10, and 12,000–15,500 for Lv 11+) so 3-star finishes peak during *Sprout Bonus Time!* Kept the star progress bar visible during Bonus Time, positioned star markers at true threshold ratios with `transform: scale` pop animations, and added `playStarChime(1 | 2 | 3)`.
- **SFX Punch, Cozy Night Contrast & Loft UX (`src/utils/audio.ts`, `src/components/Match3Screen.tsx`, `src/components/HomeScreen.tsx`, `src/components/RoamingCritter.tsx`, `src/index.css`):** Added a ~140ms low-pass warm thump layer to `playBombBlast`, `playSpecialCreate`, and `playRainbowBurst`; boosted Cozy Night Acorn and Special Tile contrast; anchored Bonus Time floating score popups to blast coordinates with collision staggering; lowered the Loft pet speech bubble below the night window; and added a high-contrast `.bond-pop-pill` (`+1 bond!`) readable on wood floors in both Daylight and Cozy Night.

---

## [0.9.2] — 2026-12-10
### Added
- **Critter Wishlist Loop (`src/types/game.ts`, `src/utils/storage.ts`, `src/data/decorItems.ts`, `src/data/i18n.ts`, `src/App.tsx`, `src/components/HomeScreen.tsx`, `src/components/ShopModal.tsx`, `src/components/Match3Screen.tsx`, `src/index.css`):**
  - Added optional `completedWishIds?: string[]` to `lumigrove_player_save_v1` (defaulting to `[]` for legacy saves) and defined `LOFT_WISHES` (9 purchasable Loft decor items sorted by Dew Coin price ascending, 50–140 coins) with `getActiveLoftWish(save)` skipping already-placed items and activating once `clearedCount >= 1`.
  - Added an interactive theme-aware Critter Wishlist pill on the Loft (`HomeScreen`) showing coins needed (tap launches next level), `Ready to buy!` (tap opens `ShopModal` scrolled and highlighted to that item, dismissible via Android Back), or `Place [Item] in your loft!` (tap opens Decorate mode with that item selected).
  - Placing the active wish item records `completedWishIds`, awards `+1` Booster (`paw`/`cross`/`shuffle`) in `save.boosters`, plays `playCritterChirp('levelUp')`, animates GPU-only (`transform`/`opacity`) floating hearts, and shows a `Wish fulfilled! +1 Booster` toast.
  - Added a compact wishlist progress line inside the `Grove Cleared!` victory card in `Match3Screen` showing either remaining Dew Coins needed or `Ready in Loft!`.
- **10-Second FTUE Onboarding, Progressive Loft Disclosure & Cozy Lanterns Win Streak (`src/types/game.ts`, `src/utils/storage.ts`, `src/data/i18n.ts`, `src/App.tsx`, `src/components/HomeScreen.tsx`, `src/components/MiniMusicPlayer.tsx`, `src/components/Match3Screen.tsx`, `src/index.css`):**
  - Added safe optional save fields `hasCompletedOnboarding?: boolean` (defaults to `true` for existing saves with progress, `false` for brand-new players) and `winStreak?: number` (defaults to `0`) in `lumigrove_player_save_v1`.
  - Added a 2-step FTUE Onboarding modal after Auto-Splash for new players (waving Sprout fox, player name input with `Skip`, and `Play Level 1` / `Explore Loft` CTAs, respecting `env(safe-area-inset-*)` and Android hardware Back skip).
  - Implemented Progressive Disclosure on the Loft (`clearedCount === 0` highlights `Play` with a gentle `transform: scale` pulse and `Map`/`Settings`; `>= 1` unlocks `Shop` & `Decorate` with a `New!` badge; `>= 2` unlocks `Sanctuary`; `>= 3` unlocks `Daily Quests` & `Lucky Chest`; `>= 5` unlocks `Endless`).
  - Compacted `MiniMusicPlayer` into a single 44×44px circular music-note button in the top-right header cluster with a tap-to-open mini-popover (dismissible by tapping outside or Android Back), freeing the Loft window.
  - Added **Cozy Lanterns** win streak (3 lanterns near `Play` in Loft and in the `Match3Screen` top HUD): winning campaign levels increments `winStreak` and spawns `Math.min(winStreak, 3)` pre-placed Special Tiles (`row`, `col`, or `bomb`) on valid campaign board tiles at level start; losing or quitting/restarting mid-level after 1+ moves resets `winStreak` to `0` with a Pause-modal warning.
- **Daylight / Cozy Night Theme System (`index.html`, `styles.xml`, `storage.ts`, `index.css`, `App.tsx`, `AccountModal.tsx`, `i18n.ts`):** Added an explicit `Daylight` / `Cozy Night` switcher in `AccountModal` persisted in `lumigrove_player_save_v1` (`theme?: 'light' | 'dark'`), pre-mount `data-theme` hydration in `index.html`, `android:forceDarkAllowed="false"` in `android/app/src/main/res/values/styles.xml`, and a warm Cozy Night CSS variable palette (`#1B1715` app bg, `#28221E` surfaces, `#332B26` modal headers, `#F6EFE4` text, `#F5B963` accent) plus `#1D2620`/`#243028` Match-3 board cells.
- **Auto-Splash Screen & Autoplay Audio Unlock (`src/App.tsx`, `src/utils/audio.ts`, `MainActivity.java`, `src/data/i18n.ts`):** Converted the blocking `Tap to Enter` screen into a 60fps (`opacity`/`transform`) 0.8s Auto-Splash with tap-to-skip, `pointer-events: none` during the 250ms fade-out, theme-synced surfaces, and Android Back exit support; added `setMediaPlaybackRequiresUserGesture(false)` in `MainActivity.java` for APK BGM autoplay and `tryAutoStartMusic()` with a `{ once: true, capture: true }` `pointerdown` fallback on Web.

### Improved
- **Cozy Night Contrast, Loft Night Scene & Match-3 Polish (`index.css`, `MiniMusicPlayer.tsx`, `LoftRoomScene.tsx`, `CozyBackdrop.tsx`, `LevelSelectScreen.tsx`, `CritterPuppet.tsx`, `Match3Screen.tsx`):**
  - Fixed `.cozy-title-stroke`, `.cozy-btn`, `.cozy-btn-sm`, `MiniMusicPlayer`, and Loft floating buttons in `[data-theme="dark"]` using `--cozy-title-outline` (`#1B1715`), `--cozy-border` (`#4A3F37`), and `/95` surface overrides so the `Sprout's Loft` logo, track names, and HUD buttons are crisp in Cozy Night.
  - Added Cozy Night wall/floor tones (`#2C241E` / `#261F1A` wall, `#4A3728` / `#3D2D20` wood floor) and a starry night window (`#1A2438`) in `LoftRoomScene`, plus night sky/hill palettes (`#1A2230`, `#1E2E26`, `#18251F`) in `CozyBackdrop` for Match-3.
  - Updated `LevelSelectScreen` zig-zag path/locked nodes (`#3E352E` / `#4D4238` with `#DFD4C4` numbers) and Sanctuary locked critter silhouettes (`.critter-locked-silhouette`) for clear Cozy Night contrast.
  - Fixed Match-3 tutorial banner overlap via `AnimatePresence mode="wait"` (auto-hidden on Bonus Time/end), moved `Nice!`/`Purrfect!` above the top board border, and updated the `Grove Cleared!` Victory modal to use theme surface/text tokens.
- **Modal Header Tokens & Match-3 Polish (`ShopModal.tsx`, `CozyMilestonesModal.tsx`, `GemTile.tsx`, `Match3Screen.tsx`):** Replaced hardcoded cream modal headers with CSS theme variables, pushed Special Tile `row`/`col` striper arrows to the outer edges so gem faces stay clear, auto-hid tutorial tips during *Sprout Bonus Time!* or level end, and added collision-offsetting to simultaneous floating score popups.
- **60fps Match-3 Game Feel, Silhouettes & Thumb Ergonomics (`Match3Screen.tsx`, `GemTile.tsx`, `audio.ts`, `index.css`, `i18n.ts`):**
  - Redesigned the pink `blossom` gem SVG into a 5-petal flower silhouette so it is immediately distinct from the yellow `amber` honey pot, boosted Moss tile contrast with bright `#BEF264` corner brackets and `#1B5E3A` backing, and added GPU-only (`transform`/`opacity`) pulsing rings and bolder 2-way arrows to Special Tiles.
  - Added `+7%` per-step pitch escalation (capped cleanly) to `playMatch(comboStep)` and `playBonusPop(bonusStep)` in `audio.ts`, plus a 35ms micro hit-stop and 120ms `±2px` `translate3d` board shake on Match-4+, Special Tiles, and companion skills.
  - Overhauled *Sprout Bonus Time!* by removing the center-of-board banner, moving the status pill to the top HUD, and accelerating blast intervals toward the finale; moved `Nice!` / `Purrfect!` callouts to the top edge of the board with a high-contrast dark-ink pill.
  - Added `env(safe-area-inset-bottom)` bottom thumb clearance, 1-word Booster labels (`Pop`, `Cross`, `Shuffle` via `EN_TRANSLATIONS`), a pulsing `CAST!` halo on the companion skill button, directional swap-axis hint nudges, and a gliding hand/arrow indicator on the first tutorial move.
- **Warm Cream Launch Background (`index.html`, `capacitor.config.ts`):** Added inline `#FFF8E7` background styling to `html`, `body`, and `#root` in `index.html` and set `backgroundColor: '#FFF8E7'` in `capacitor.config.ts` to eliminate black WebView flashes on startup.
- **Cozy Milestones & Account Modal Layout (`AccountModal.tsx`, `CozyMilestonesModal.tsx`):** Replaced the hardcoded `/12` level total in `AccountModal` with dynamic `LEVELS.length`, fixed `Warm Welcome` title truncation in `CozyMilestonesModal` with wrapping `leading-tight` typography, and reordered `AccountModal` to place player info and Audio/Haptics controls at the top while collapsing `.json` Backup/Restore into a bottom section.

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
