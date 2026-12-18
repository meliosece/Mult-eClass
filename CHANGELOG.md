# Changelog

All notable changes to **Mult-eClass** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Versioning Policy**: Unless explicitly instructed otherwise by the developer, every new version increments **only the smallest digit `z`** in `x.y.z` (e.g., `1.1.3 → 1.1.4 → 1.1.5`) until the developer explicitly decides to move to `1.2.x` or a new major version.

Version synchronization across `package.json`, `package-lock.json`, `android/app/build.gradle` (`versionName` & `versionCode`), `src/version.ts`, and release APK naming is managed via `scripts/version.mjs`:

```bash
npm run version:bump            # defaults to patch (z increment: x.y.z -> x.y.(z+1))
npm run version:bump -- minor   # only when explicitly requested by the developer
npm run version:sync            # re-sync all manifests from package.json
```

---

## [1.1.3] - 2026-12-18

### Added
- **Spells `.` Title-Only Search Flag & Positive/Negative Advanced Search**:
  - Prefixing a spell search with `.` (e.g. `.fire`, or tapping the `.Title` button) matches **only spell titles**, while standard searches match both titles and descriptions.
  - Added collapsible **Advanced Search** with tri-state **Positive (`+` Include) / Negative (`−` Exclude)** filter chips for **Components** (Verbal, Somatic, Material, Concentration, Ritual), **Casting Time**, **Range**, **Duration**, **Damage Type** (all 13 5e types), and **Saving Throw** (STR/DEX/CON/INT/WIS/CHA).
- **Resizable Split Screen**: Click/touch and drag the glowing divider border (in both portrait vertical and landscape horizontal split-screen) to freely resize panes between `20%` and `80%` (double-click divider to reset to `50/50`).
- **Settings Tool Ordering & Alphabetical Option**: Added an **"Always Show Tools Alphabetically (A–Z)"** toggle, one-tap **"Sort List A–Z"** and **"Default Order"** buttons, plus drag-and-drop & Up/Down reordering in Settings.
- **Photo & QR Vault Tool (`Vault`)**: Offline IndexedDB-backed vault to capture/import and store photos (character sheets, maps, handouts) and saved QR codes, with a zoomable & rotatable viewer and one-tap QR tag import.
- **Camera & Offline QR Scanner Tool (`Camera`)**: Dual-mode live camera + photo capture tool that saves photos directly to the Vault and scans QR codes offline (`jsQR`), parsing embedded tags (`[TYPE:...]`, `[NAME:...]`, `[DESC:...]`, etc.) to reconstruct typed objects and save them as Items, Creatures, Spells, Features, Abilities, or Notes (or save the QR into the Vault).
- **Tagged QR Generator Tool (`QR Maker`)**: Select an object type (Item, Creature, Spell, Feature, Ability, Handout/Note), fill structured fields (Name, Rarity, Cost, CR, Level, Description, etc.) or load from Custom Content, and generate a scannable offline QR code (`qrcode`) with Full-Screen display, PNG export, Save to Vault, and embedded tag inspection.
- **Custom Content Library Tool (`Custom`)**: Sub-selector hub for **Items**, **Creatures**, **Spells**, **Features**, **Abilities**, and **Handouts & Notes** — view, create, edit, delete, send any created object straight to the **QR Generator**, or send custom Creatures to Initiative.
- **Android Camera Support**: Added `CAMERA` permission (optional hardware feature) to `AndroidManifest.xml` for live camera & QR scanning inside the Android APK.

### Changed
- Renamed previous release `1.2.0` to **`1.1.2`** and established the patch-only (`z` in `x.y.z`) automatic versioning policy in `CHANGELOG.md`, `AGENTS.md`, and `scripts/version.mjs`.

---

## [1.1.2] - 2026-12-17 *(renamed from 1.2.0)*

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
