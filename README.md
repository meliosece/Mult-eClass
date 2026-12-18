# Mult-eClass — Offline D&D 5e14 Toolkit & Teaching Companion

**Mult-eClass** is a strictly offline-first, minimalist cyberpunk neon **Android** application and **D&D 5e (2014 / 5e14)** data archive built for personal tabletop play, Dungeon Mastering, and teaching 5e14 rules.

![Mult-eClass Logo](assets/logo/app-icon-1024.png)

---

## Key Features

### 1. Minimalist Cyberpunk Neon Workspace
- **7 Built-in Themes** (configurable in Settings):
  - **Neon Crimson** (Purple & Red — Default)
  - **Solar Overdrive** (Orange & Red)
  - **Synthwave Pulse** (Purple & Blue)
  - **Acid Matrix** (Emerald & Cyber Teal)
  - **Arcane Gold** (Gold, Ruby & Obsidian)
  - **Ghost Chrome** (Arctic Cyan & Slate)
  - **Daylight Minimal** (High-contrast light mode for bright classrooms/tables)
- **Compact Home Tool Grid**: 22 compact neon tool tiles (configurable 3-column or 4-column grid in portrait, dense shorter cards in landscape), reorderable via drag-and-drop/arrows or automatic **Alphabetical (A–Z)** mode, scalable (`70%–140%`), with an option to hide descriptions (icon + name only) and individually toggleable in Settings.
- **Adaptive Landscape Mode, Quick Scale & Keep Screen Awake**: Automatically switches to a right-edge icon rail (Home, Quick Search popover, Split-Screen, Keep Screen Awake, `+`/`-` UI scale buttons above Settings), a collapsible left-edge Pinned Tools sidebar, Left/Right split-screen, and an optional full-screen landscape setting that extends across Android system bars and display cutouts.
- **Phone Back Button History**: Hardware/gesture Back steps back one page level at a time across tool detail views, modals, previously visited or swapped tools, split-screen states, Settings, and Home.
- **Configurable Pinned Tools Dock**: Pin favorite tools for instant switching without returning Home — dockable at **Bottom Bar**, **Top Banner**, **Left Sidebar**, **Right Sidebar**, **Floating Side Boxes**, or **Hidden** (and automatically a collapsible side bar in landscape unless Hidden).
- **Resizable Split-Screen Multi-Tool Workspace**: Open two tools simultaneously (Top/Bottom or Side-by-Side in portrait, automatically Left/Right in landscape), drag the neon border to resize panes freely (`20%–80%`), with instant pane selectors and swap button.

### 2. All 22 Built-in Offline Tools
1. **Initiative Tracker** — Preset creatures from the 5e14 Bestiary (with x1–x4 multi-spawn & auto-rolled DEX initiative), saved Party Presets, quick-add combatants (Init, HP, AC, Conditions), round/turn tracker, and **pressable HP pill** opening a Damage/Heal/Temp-HP dialog that automatically accumulates **Total Damage Taken** alongside **Remaining HP**.
2. **Turn & Session Timers** — One-tap preset timer cards (`30s`, `1m`, `2m`, `5m`, `10m`, `1h`) plus custom countdown cards, each with an independent **Phone Buzz at 00:00** toggle. Timers continue running across all tools with live header indicator, Web Audio chime, vibration buzz, and Android notifications.
3. **Real-Life Alarms** — Real-time digital clock + scheduled notifications at exact wall-clock times (e.g., break reminders or session wrap-up), backed by Capacitor Local Notifications.
4. **Dice Roller** — Quick `d4`–`d100`, count & modifier controls, Advantage/Disadvantage toggle, safe custom formula parser (`2d6+4`, `4d6kh3`, `8d6`), saved macro buttons, and Crit/Fumble roll history.
5. **Spells 5e14** — All **574** crawled 5e14 spells with `.` title-only search flag, tri-state positive (`+`) / negative (`−`) **Advanced Search** (components V/S/M, casting time, range, duration, damage types, saving throws), level/class/school filters, and bookmarks.
6. **Classes & Subclasses** — All **14** 5e14 classes with full progression tables, features, multiclass prerequisites, and **254** nested subclasses.
7. **Races & Subraces** — **273** crawled 5e14 races, lineages, subraces, and variants filterable by Core / Sourcebook / UA.
8. **Feats 5e14** — **198** crawled feats with prerequisites, official/UA filters, and bookmarks.
9. **Backgrounds** — **101** crawled 5e14 backgrounds with skill/tool proficiencies, equipment, and features.
10. **Bestiary** — **424** offline 5e14 creatures (complete 5e14 SRD + expanded OGL monsters) with **Sort By** buttons (Name, CR, HP, AC, Size), multi-criteria filters (Type, CR, Size, Alignment, Legendary, Flying, Swimmer, Reactions), full stat blocks, and one-tap **Send to Initiative**.
11. **5e14 Basic Shop** — **214** adventuring gear, tools, mounts, vehicles, trade goods, and services + weapons & armor, with interactive coin cart & market haggle multiplier.
12. **Magic Items Shop** — **1,403** magic items (wikidot + Open5e extras) with rarity/attunement filters, suggested GP pricing, and instant **Settlement Shop Inventory Generator** (Village / Town / City / Arcane).
13. **Weapons Table** — All **40** 5e14 simple, martial, and setting weapons with interactive rule tooltips on every weapon property.
14. **Armor Table** — All **14** 5e14 light/medium/heavy armors & shields with a live **DEX Modifier + Shield AC Calculator**, STR requirements, Stealth warnings, and Don/Doff times.
15. **Name & DM Generators** — Multi-race fantasy name generator, instant NPC cards (with 1-tap Save to Notes), tavern names, plot hooks, weather, and pocket loot sparks.
16. **Session Notes** — Offline campaign notebook supporting **Quick Notes**, **Normal Notes** (folders, tags, pin-to-top, Session Log / NPC templates), and **Freehand Drawing Canvases** (movable & expandable canvas with colors, multi-size erasers, undo/redo) with delete confirmation dialogs.
17. **Multiclass Planner** — Signature 5e14 multiclass calculator for combined caster level, official 1st–9th level spell slots, Warlock Pact Magic, proficiency bonus, average HP, and ability prerequisites.
18. **Quick Rules & Wikidot Extras** — 5e14 Combat Actions, Conditions, Cover, Rest, Carry/Jump calculator, plus **194** crawled wikidot reference pages (Eldritch Invocations, Artificer Infusions, Maneuvers, Disciplines, Poisons, Blessings, Charms, Dark Gifts, Epic Boons, Madness, Trinkets, Siege Equipment, etc.).
19. **Photo & QR Vault** — Offline IndexedDB storage for character sheet photos, maps, handouts, and saved QR codes with zoomable/rotatable viewer and one-tap QR object reconstruction.
20. **Camera & QR Scanner** — Live camera & file capture for saving photos into the Vault and scanning tagged QR codes offline (`jsQR`) to reconstruct typed objects directly into Custom Content.
21. **QR Generator** — Structured form panels for Items, Creatures, Spells, Features, Abilities, and Notes that embed tags (`[MEC:V1][TYPE:...][NAME:...][DESC:...]`) into scannable offline QR codes, with Full-Screen display, PNG export, and Save to Vault.
22. **Custom Content Library** — Sub-selector hub for custom Items, Creatures, Spells, Features, Abilities, and Handouts — create, edit, store, send any object to the QR Generator, or send custom Creatures to Initiative.

---

## Offline 5e14 Research Archive (`data/5e14/`)

All crawled and normalized 5e14 data is stored in human-readable indented JSON inside [`data/5e14/`](data/5e14/) for study and teaching, with compact minified copies bundled inside [`public/data/`](public/data/) (~7.33 MB total):

| Dataset | Entries | Source |
|---|---:|---|
| `spells.json` | 574 | `dnd5e.wikidot.com` (2014) |
| `classes.json` | 14 (254 subclasses) | `dnd5e.wikidot.com` (2014) |
| `races.json` | 273 | `dnd5e.wikidot.com` (2014) |
| `feats.json` | 198 | `dnd5e.wikidot.com` (2014) |
| `backgrounds.json` | 101 | `dnd5e.wikidot.com` (2014) |
| `magic_items.json` | 1,403 | `dnd5e.wikidot.com` + Open5e |
| `bestiary.json` | 424 | Open5e 5e14 SRD + OGL |
| `equipment.json` | 40 weapons, 14 armor, 214 gear | `dnd5e.wikidot.com` + 5e14 PHB |
| `extras.json` | 194 | `dnd5e.wikidot.com` (2014) |

Re-run the crawlers anytime via:
```bash
python crawler/crawl_wikidot.py
python crawler/fetch_open5e.py
```

---

## Offline Security Architecture

Designed strictly for **personal offline use**:
- **Zero External Network Calls**: Strict Content Security Policy (`default-src 'self'; connect-src 'self'; object-src 'none'`), zero external CDNs/fonts/analytics, and a defense-in-depth local asset path guard.
- **Android OS-Level Offline Lock**: `android/app/src/main/res/xml/network_security_config.xml` disables cleartext HTTP and trusts **zero external Certificate Authorities**, blocking any outbound remote TLS traffic while Capacitor's in-process local asset handler operates offline.
- **Hardened WebView & Privacy**: `android:allowBackup="false"`, `android:usesCleartextTraffic="false"`, disabled WebView file/content/geolocation/mixed-content access, prototype-pollution-safe JSON parsing, and input sanitization.
- **Automated Audit**: Run `npm run audit:security` and `npm test`.

---

## Building & Installing the Android APK

See [CHANGELOG.md](CHANGELOG.md) for release notes and version management commands (`npm run version:bump`, `npm run version:sync`). Running `python scripts/build_apk.py` locally (with `MULTECLASS_KEY_PASS` set for your personal keystore) outputs a signed APK at `releases/Mult-eClass-v<version>.apk`; GitHub Actions also builds an installable debug APK artifact on every push and `v*` tag.

To rebuild locally:
```bash
npm install
npm test
npm run audit:security
npm run build
npx cap sync android
python scripts/build_apk.py
```

### Installing on Android
1. Upload the built APK (e.g. `releases/Mult-eClass-v1.1.3.apk` or the GitHub Actions `Mult-eClass-v1.1.3` artifact) to your Google Drive.
2. Open Google Drive on your Android phone and download the APK.
3. Tap the downloaded APK and allow **"Install unknown apps"** for Drive/Files when prompted.
4. Launch **Mult-eClass** — grant Notification permission if you want Real-Life Alarms and background Timer alerts!
