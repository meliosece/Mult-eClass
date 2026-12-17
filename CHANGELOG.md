# Changelog

All notable changes to **Mult-eClass** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Version synchronization across `package.json`, `package-lock.json`, `android/app/build.gradle` (`versionName` & `versionCode`), `src/version.ts`, and release APK naming is managed via `scripts/version.mjs`:

```bash
npm run version:bump -- patch   # or minor, major, or explicit x.y.z
npm run version:sync            # re-sync all manifests from package.json
```

---

## [1.2.0] - 2026-12-17

### Added
- **Side-Bar UI Scale (`+` / `-`) Controls**: Added quick plus (`+`) and minus (`-`) UI scaling buttons directly above the Settings gear on the right side bar in landscape (and in the portrait top bar), scaling fonts (`70%–140%`) and layout spacing across all 18 tools including micro pixel-size text utilities.
- **Keep Screen Awake Toggle**: Added a Keep Screen Awake toggle on the landscape right side bar, portrait header, and Settings, backed by native Android `WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON` (via `DisplayModePlugin`) and the Web Screen Wake Lock API.
- **Notes: Quick Note, Normal Note & Interactive Drawing Canvas**: Clicking **New** in Session Notes now opens note type options for **Quick Note** (fast scratchpad), **Normal Note** (folders, tags & templates), or **Drawing** (freehand movable & expandable canvas with 10 preset colors + custom color picker, brush sizes, multi-size erasers, undo/redo, pan/move mode + two-finger touch pan, and canvas expansion).
- **Notes Delete Confirmation Dialog**: Deleting any note (from the editor or list) now prompts a confirmation dialog before permanently removing the note.
- **Per-Timer Buzz Toggle**: Each countdown timer card (and the New Timer form) now includes an independent **Buzz** toggle controlling phone vibration (`Haptics.vibrate` / Web Vibration API + silent/buzz Android notification channels) when the timer reaches `00:00`.
- **Bestiary Filters & Sort By Buttons**: Added **Sort By** buttons (**Name**, **CR**, **HP**, **AC**, **Size** with ascending/descending toggle) alongside expanded filters for **Type**, **CR Band**, **Size**, **Alignment**, **Legendary**, **Flying**, **Swimmer**, and **Has Reactions**.

---

## [1.1.1] - 2026-12-17

### Added
- **Automatic Landscape Mode**: Detects device orientation and switches to a dedicated landscape workspace (keyboard-safe on native Android via `screen.orientation`).
- **Landscape Side Navigation Rail**: Replaces the top header bar and inline Home search bar with a slim side rail containing **Home**, **Search** (opening a floating quick-search & tool launcher popover), **Split-Screen**, **Running Timers** badge, and **Settings** icons.
- **Collapsible Landscape Pinned Tools Sidebar**: Moves pinned tools to a compact side bar in landscape mode that can be collapsed to a minimal edge tab and expanded anytime.
- **Full-Screen Landscape Setting (Edge-to-Edge + Display Cutout)**: New Settings toggle (*Full-Screen Landscape — Use Entire Screen*) backed by a native Android `DisplayModePlugin` (`WindowCompat.setDecorFitsSystemWindows`, `WindowInsetsControllerCompat`, and `layoutInDisplayCutoutMode`) to hide system bars and eliminate unused left/right cutout margins in landscape.
- **Compact Landscape Tool Grid & UI Size Scale**: Home tool cards automatically become smaller and shorter in landscape so more tools fit on screen, paired with a new **Tool & UI Size Scale** slider (`75%–120%`) and quick presets (`XS 80%`, `S 90%`, `M 100%`, `L 115%`) in Settings.
- **Hide Tool Descriptions Option**: New Settings toggle to hide card subtitles on Home, displaying only the icon and tool name (using ultra-compact single-row tiles in landscape).
- **Automatic Left/Right Landscape Split-Screen**: Split-screen automatically arranges panes side-by-side (Left & Right) whenever the device is in landscape orientation.
- **Phone Back Button Navigation**: Wires Android hardware/gesture Back (`@capacitor/app`) and browser `popstate` to a navigation history stack + LIFO sub-view back handlers — stepping back one level at a time across tool detail views/modals, previous tools (including swapped tools), split-screen states, Settings, and Home, and minimizing cleanly at Home without killing running timers.
- **Changelog & Version Management**: Added `CHANGELOG.md`, `scripts/version.mjs`, `src/version.ts`, dynamic versioned APK output in `scripts/build_apk.py`, and in-app version badge (`v1.1.1`).

---

## [1.0.0] - 2026-12-17

### Added
- Initial offline-first cyberpunk neon D&D 5e (2014 / 5e14) Android app and dataset archive.
- All 18 offline tools: Initiative Tracker, Turn & Session Timers, Real-Life Alarms, Dice Roller, Spells 5e14, Classes & Subclasses, Races & Subraces, Feats 5e14, Backgrounds, Bestiary, 5e14 Basic Shop, Magic Items Shop, Weapons Table, Armor Table, Name & DM Generators, Session Notes, Multiclass Planner, and Quick Rules & Wikidot Extras.
- 7 customizable themes, configurable pinned dock, split-screen workspace, strict offline CSP & Android network security lock, and signed Android APK build pipeline.
