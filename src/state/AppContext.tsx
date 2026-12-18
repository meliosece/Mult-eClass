import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import {
  AppSettings,
  Combatant,
  CountdownTimer,
  CustomObject,
  CustomObjectType,
  DiceMacro,
  DiceRollRecord,
  NoteEntry,
  PartyPreset,
  RealLifeAlarm,
  ToolId,
  VaultCategory,
  VaultItem,
} from '../types/app';
import { MonsterEntry } from '../types/dnd';
import { THEMES, applyTheme } from '../themes/themes';
import { DEFAULT_TOOL_ORDER } from './toolRegistry';
import { loadState, saveState } from '../services/storage';
import { deleteVaultMedia, saveVaultMedia } from '../services/vaultDb';
import {
  cancelNativeNotification,
  initNotifications,
  scheduleNativeNotification,
  triggerHaptic,
  triggerImmediateAlert,
} from '../services/notifications';
import { clampInt, sanitizeShortLabel, sanitizeText } from '../services/security';
import { useLandscape } from '../hooks/useLandscape';
import {
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  UI_SCALE_STEP,
  applyUiScale,
  syncDisplayMode,
  syncKeepScreenAwake,
} from '../services/displayMode';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'purple-red',
  toolOrder: DEFAULT_TOOL_ORDER,
  sortToolsAlphabetically: false,
  hiddenTools: [],
  pinnedTools: ['initiative', 'dice', 'timers', 'spells', 'notes'],
  dockPosition: 'bottom',
  gridColumns: 3,
  splitDirection: 'vertical',
  splitRatio: 50,
  hapticsEnabled: true,
  soundAlertsEnabled: true,
  landscapeFullscreen: true,
  toolScale: 100,
  hideToolDescriptions: false,
  landscapeDockCollapsed: false,
  keepScreenAwake: false,
};

const DEFAULT_TIMERS: CountdownTimer[] = [
  { id: 'preset-30s', label: 'Turn Speed (30s)', durationSec: 30, remainingSec: 30, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
  { id: 'preset-1m', label: 'Combat Round (1m)', durationSec: 60, remainingSec: 60, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
  { id: 'preset-2m', label: 'Decision Clock (2m)', durationSec: 120, remainingSec: 120, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
  { id: 'preset-5m', label: 'Puzzle / Trap (5m)', durationSec: 300, remainingSec: 300, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
  { id: 'preset-10m', label: 'Short Break (10m)', durationSec: 600, remainingSec: 600, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
  { id: 'preset-60m', label: 'Torch / Spell (1h)', durationSec: 3600, remainingSec: 3600, running: false, startedAt: null, endAt: null, completed: false, isPreset: true, vibrateOnComplete: true },
];

const DEFAULT_PARTY_PRESETS: PartyPreset[] = [
  {
    id: 'starter-party',
    name: 'Starter Teaching Party (Lvl 3)',
    members: [
      { name: 'Aelar (Wizard)', dexMod: 2, maxHp: 20, currentHp: 20, tempHp: 0, ac: 15, isPlayer: true, notes: 'Shield + Mage Armor' },
      { name: 'Bryn (Paladin)', dexMod: 0, maxHp: 31, currentHp: 31, tempHp: 0, ac: 18, isPlayer: true, notes: 'Chain Mail + Shield' },
      { name: 'Kael (Rogue)', dexMod: 3, maxHp: 24, currentHp: 24, tempHp: 0, ac: 15, isPlayer: true, notes: 'Sneak Attack 2d6' },
      { name: 'Lyra (Cleric)', dexMod: 1, maxHp: 27, currentHp: 27, tempHp: 0, ac: 16, isPlayer: true, notes: 'Healing Word ready' },
    ],
  },
];

const DEFAULT_MACROS: DiceMacro[] = [
  { id: 'm-atk', label: 'Attack (+5)', formula: '1d20+5' },
  { id: 'm-gs', label: 'Greatsword', formula: '2d6+3' },
  { id: 'm-fb', label: 'Fireball', formula: '8d6' },
  { id: 'm-heal', label: 'Potion Heal', formula: '2d4+2' },
  { id: 'm-sa', label: 'Sneak (3d6)', formula: '1d8+3d6+4' },
  { id: 'm-stat', label: '4d6 Drop Low', formula: '4d6kh3' },
];

const DEFAULT_NOTES: NoteEntry[] = [
  {
    id: 'welcome-note',
    title: 'Campaign Quick-Start & Teaching Guide',
    folder: 'Campaign',
    tags: ['5e14', 'dm', 'teaching'],
    content:
      '# Mult-eClass Offline Companion\n\n- **Split-Screen**: Tap the Split icon in the top bar to open two tools side-by-side or stacked (e.g., Initiative + Spells or Bestiary).\n- **Pinned Dock**: Pin favorite tools in Settings and dock them at the Bottom, Top, Left, Right, or Floating Side Boxes.\n- **Combat Damage**: Tap any combatant HP pill in Initiative to add damage — it tracks both Total Damage Taken and Remaining HP automatically.\n- **100% Offline**: All 5e14 data lives inside the app with zero network permissions.',
    updatedAt: Date.now(),
    pinned: true,
  },
];

export interface ActiveAlertToast {
  id: string;
  title: string;
  body: string;
}

interface NavSnapshot {
  activeTool: ToolId | 'home' | 'settings';
  secondaryTool: ToolId | null;
  splitEnabled: boolean;
}

interface AppContextValue {
  // Navigation, Landscape & Split screen
  activeTool: ToolId | 'home' | 'settings';
  secondaryTool: ToolId | null;
  splitEnabled: boolean;
  isLandscape: boolean;
  homeSearchQuery: string;
  setHomeSearchQuery: (q: string) => void;
  openTool: (tool: ToolId | 'home' | 'settings', pane?: 1 | 2) => void;
  toggleSplit: () => void;
  setSecondaryTool: (tool: ToolId | null) => void;
  swapSplitPanes: () => void;
  goBack: () => boolean;
  canGoBack: boolean;
  registerBackHandler: (handler: () => boolean) => () => void;

  // Settings
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  togglePinTool: (id: ToolId) => void;
  resetSettings: () => void;
  increaseUiScale: () => void;
  decreaseUiScale: () => void;
  toggleKeepScreenAwake: () => void;

  // Persistent Timers
  timers: CountdownTimer[];
  startOrToggleTimer: (id: string) => void;
  resetTimer: (id: string) => void;
  addTimer: (label: string, durationSec: number, vibrateOnComplete?: boolean) => void;
  toggleTimerBuzz: (id: string) => void;
  deleteTimer: (id: string) => void;
  runningTimersCount: number;

  // Real-Life Alarms
  alarms: RealLifeAlarm[];
  addAlarm: (label: string, time24: string, repeatDaily: boolean, notes?: string) => void;
  toggleAlarm: (id: string) => void;
  deleteAlarm: (id: string) => void;
  activeAlarmsCount: number;

  // Initiative & Party
  combatants: Combatant[];
  round: number;
  turnIndex: number;
  setCombatants: React.Dispatch<React.SetStateAction<Combatant[]>>;
  addCombatant: (c: Omit<Combatant, 'id'>) => void;
  applyDamageOrHeal: (id: string, amount: number, mode: 'damage' | 'heal' | 'temp') => void;
  toggleCondition: (id: string, condition: string) => void;
  removeCombatant: (id: string) => void;
  sortCombatants: () => void;
  nextTurn: () => void;
  prevTurn: () => void;
  resetCombat: () => void;
  sendMonsterToInitiative: (m: MonsterEntry) => void;
  partyPresets: PartyPreset[];
  saveCurrentPartyPreset: (name: string) => void;
  loadPartyPreset: (presetId: string) => void;
  deletePartyPreset: (presetId: string) => void;

  // Notes
  notes: NoteEntry[];
  saveNote: (note: NoteEntry) => void;
  deleteNote: (id: string) => void;

  // Dice
  diceHistory: DiceRollRecord[];
  diceMacros: DiceMacro[];
  addDiceRoll: (rec: DiceRollRecord) => void;
  clearDiceHistory: () => void;
  addDiceMacro: (label: string, formula: string) => void;
  deleteDiceMacro: (id: string) => void;

  // Bookmarks
  bookmarks: string[];
  toggleBookmark: (key: string) => void;

  // Custom Content & QR Generator Draft
  customObjects: CustomObject[];
  saveCustomObject: (
    obj: Omit<CustomObject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number }
  ) => CustomObject;
  deleteCustomObject: (id: string) => void;
  qrGeneratorDraft: Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'> | null;
  setQrGeneratorDraft: (
    draft: Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'> | null
  ) => void;
  sendObjectToQrGenerator: (
    obj: Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'>
  ) => void;

  // Photo & QR Vault
  vaultItems: VaultItem[];
  addVaultItem: (input: {
    title: string;
    category: VaultCategory;
    dataUrl: string;
    mimeType?: string;
    notes?: string;
    tags?: string[];
    qrPayload?: string;
    linkedObjectType?: CustomObjectType;
  }) => Promise<VaultItem>;
  updateVaultItem: (id: string, patch: Partial<Pick<VaultItem, 'title' | 'category' | 'notes' | 'tags'>>) => void;
  deleteVaultItem: (id: string) => Promise<void>;

  // Alert Toast
  toast: ActiveAlertToast | null;
  dismissToast: () => void;
  showToast: (title: string, body: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nextAlarmDate(time24: string): Date {
  const [hStr, mStr] = time24.split(':');
  const h = clampInt(Number(hStr), 0, 23, 12);
  const m = clampInt(Number(mStr), 0, 59, 0);
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target.getTime() <= Date.now()) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = loadState<Partial<AppSettings>>('settings', {});
    // Ensure any newly added tools are always present in toolOrder
    const savedOrder = Array.isArray(saved.toolOrder) ? saved.toolOrder : DEFAULT_TOOL_ORDER;
    const mergedOrder: ToolId[] = [
      ...savedOrder.filter((id): id is ToolId => DEFAULT_TOOL_ORDER.includes(id as ToolId)),
      ...DEFAULT_TOOL_ORDER.filter((id) => !savedOrder.includes(id)),
    ];
    return { ...DEFAULT_SETTINGS, ...saved, toolOrder: mergedOrder };
  });

  const [activeTool, setActiveTool] = useState<ToolId | 'home' | 'settings'>('home');
  const [secondaryTool, setSecondaryTool] = useState<ToolId | null>('dice');
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [canGoBack, setCanGoBack] = useState(false);

  const isLandscape = useLandscape();

  const navStateRef = useRef<NavSnapshot>({
    activeTool: 'home',
    secondaryTool: 'dice',
    splitEnabled: false,
  });
  navStateRef.current = { activeTool, secondaryTool, splitEnabled };

  const navHistoryRef = useRef<NavSnapshot[]>([]);
  const backHandlersRef = useRef<Array<{ id: number; handler: () => boolean }>>([]);
  const nextBackHandlerIdRef = useRef(1);

  const pushHistory = useCallback((snapshot: NavSnapshot) => {
    const stack = navHistoryRef.current;
    const top = stack[stack.length - 1];
    if (
      top &&
      top.activeTool === snapshot.activeTool &&
      top.secondaryTool === snapshot.secondaryTool &&
      top.splitEnabled === snapshot.splitEnabled
    ) {
      return;
    }
    stack.push(snapshot);
    if (stack.length > 50) {
      stack.shift();
    }
    setCanGoBack(true);
    if (!Capacitor.isNativePlatform() && typeof window !== 'undefined' && window.history?.pushState) {
      try {
        window.history.pushState({ multeclassNav: stack.length }, '');
      } catch {
        // ignore in restricted environments
      }
    }
  }, []);

  const registerBackHandler = useCallback((handler: () => boolean) => {
    const id = nextBackHandlerIdRef.current++;
    backHandlersRef.current.push({ id, handler });
    return () => {
      backHandlersRef.current = backHandlersRef.current.filter((entry) => entry.id !== id);
    };
  }, []);

  const [timers, setTimers] = useState<CountdownTimer[]>(() => loadState('timers', DEFAULT_TIMERS));
  const [alarms, setAlarms] = useState<RealLifeAlarm[]>(() => loadState('alarms', []));
  const [combatants, setCombatants] = useState<Combatant[]>(() => loadState('combatants', []));
  const [round, setRound] = useState<number>(1);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [partyPresets, setPartyPresets] = useState<PartyPreset[]>(() =>
    loadState('party_presets', DEFAULT_PARTY_PRESETS)
  );
  const [notes, setNotes] = useState<NoteEntry[]>(() => loadState('notes', DEFAULT_NOTES));
  const [diceHistory, setDiceHistory] = useState<DiceRollRecord[]>(() => loadState('dice_history', []));
  const [diceMacros, setDiceMacros] = useState<DiceMacro[]>(() => loadState('dice_macros', DEFAULT_MACROS));
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadState('bookmarks', []));
  const [customObjects, setCustomObjects] = useState<CustomObject[]>(() =>
    loadState('custom_objects', [])
  );
  const [vaultItems, setVaultItems] = useState<VaultItem[]>(() => loadState('vault_items', []));
  const [qrGeneratorDraft, setQrGeneratorDraft] = useState<
    Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'> | null
  >(null);
  const [toast, setToast] = useState<ActiveAlertToast | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const showToast = useCallback((title: string, body: string) => {
    setToast({ id: makeId('toast'), title, body });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Init theme, UI scale, display mode & notifications
  useEffect(() => {
    applyTheme(settings.theme);
    applyUiScale(settings.toolScale);
    saveState('settings', settings);
  }, [settings]);

  useEffect(() => {
    const activeTheme = THEMES.find((t) => t.id === settings.theme) ?? THEMES[0];
    syncDisplayMode({
      fullscreen: isLandscape && settings.landscapeFullscreen,
      isLandscape,
      backgroundColor: activeTheme.vars['--surface'] ?? '#07060d',
      isLight: Boolean(activeTheme.isLight),
    });
  }, [isLandscape, settings.landscapeFullscreen, settings.theme]);

  useEffect(() => {
    void syncKeepScreenAwake(settings.keepScreenAwake);
  }, [settings.keepScreenAwake]);

  useEffect(() => {
    initNotifications();
  }, []);

  // Persist states
  useEffect(() => { saveState('timers', timers); }, [timers]);
  useEffect(() => { saveState('alarms', alarms); }, [alarms]);
  useEffect(() => { saveState('combatants', combatants); }, [combatants]);
  useEffect(() => { saveState('party_presets', partyPresets); }, [partyPresets]);
  useEffect(() => { saveState('notes', notes); }, [notes]);
  useEffect(() => { saveState('dice_history', diceHistory.slice(0, 60)); }, [diceHistory]);
  useEffect(() => { saveState('dice_macros', diceMacros); }, [diceMacros]);
  useEffect(() => { saveState('bookmarks', bookmarks); }, [bookmarks]);
  useEffect(() => { saveState('custom_objects', customObjects); }, [customObjects]);
  useEffect(() => { saveState('vault_items', vaultItems); }, [vaultItems]);

  // Global persistent tick loop for BOTH Countdown Timers AND Real-Life Alarms
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();

      // 1. Update running countdown timers
      setTimers((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (!t.running || !t.endAt) return t;
          const rem = Math.max(0, Math.ceil((t.endAt - now) / 1000));
          if (rem !== t.remainingSec) changed = true;
          if (rem <= 0) {
            changed = true;
            const shouldBuzz = t.vibrateOnComplete ?? true;
            triggerImmediateAlert(
              `Timer Complete: ${t.label}`,
              'Countdown finished in Mult-eClass.',
              settingsRef.current.soundAlertsEnabled,
              shouldBuzz
            );
            setToast({
              id: makeId('toast'),
              title: `⏱ ${t.label}`,
              body: shouldBuzz ? 'Timer reached 00:00! (Buzz)' : 'Timer reached 00:00!',
            });
            return { ...t, remainingSec: 0, running: false, startedAt: null, endAt: null, completed: true };
          }
          return { ...t, remainingSec: rem };
        });
        return changed ? next : prev;
      });

      // 2. Check Real-Life Clock Alarms
      const dt = new Date(now);
      const hh = String(dt.getHours()).padStart(2, '0');
      const mm = String(dt.getMinutes()).padStart(2, '0');
      const nowHM = `${hh}:${mm}`;
      const todayKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

      setAlarms((prev) => {
        let changed = false;
        const next = prev.map((a) => {
          if (!a.enabled) return a;
          if (a.time24 === nowHM && a.triggeredToday !== todayKey) {
            changed = true;
            triggerImmediateAlert(
              `Alarm: ${a.label}`,
              a.notes || `Scheduled for ${a.time24}`,
              settingsRef.current.soundAlertsEnabled,
              settingsRef.current.hapticsEnabled
            );
            setToast({
              id: makeId('toast'),
              title: `🔔 ${a.label} (${a.time24})`,
              body: a.notes || 'Real-life scheduled reminder triggered!',
            });
            if (a.repeatDaily) {
              scheduleNativeNotification({
                id: a.notificationId,
                title: `Alarm: ${a.label}`,
                body: a.notes || `Scheduled for ${a.time24}`,
                at: new Date(nextAlarmDate(a.time24).getTime() + 60_000),
              });
              return { ...a, triggeredToday: todayKey };
            }
            return { ...a, enabled: false, triggeredToday: todayKey };
          }
          return a;
        });
        return changed ? next : prev;
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const togglePinTool = useCallback((id: ToolId) => {
    setSettings((prev) => {
      const exists = prev.pinnedTools.includes(id);
      return {
        ...prev,
        pinnedTools: exists ? prev.pinnedTools.filter((t) => t !== id) : [...prev.pinnedTools, id],
      };
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const increaseUiScale = useCallback(() => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
    setSettings((prev) => ({
      ...prev,
      toolScale: Math.min(UI_SCALE_MAX, Math.round(prev.toolScale + UI_SCALE_STEP)),
    }));
  }, []);

  const decreaseUiScale = useCallback(() => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
    setSettings((prev) => ({
      ...prev,
      toolScale: Math.max(UI_SCALE_MIN, Math.round(prev.toolScale - UI_SCALE_STEP)),
    }));
  }, []);

  const toggleKeepScreenAwake = useCallback(() => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
    setSettings((prev) => {
      const next = !prev.keepScreenAwake;
      setToast({
        id: makeId('toast'),
        title: next ? 'Screen Awake: ON' : 'Screen Awake: OFF',
        body: next
          ? 'Screen will stay awake while Mult-eClass is open.'
          : 'Normal device screen timeout restored.',
      });
      return { ...prev, keepScreenAwake: next };
    });
  }, []);

  const openTool = useCallback(
    (tool: ToolId | 'home' | 'settings', pane: 1 | 2 = 1) => {
      if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
      const cur = navStateRef.current;

      if (pane === 2 && tool !== 'home' && tool !== 'settings') {
        const nextPrimary: ToolId =
          cur.activeTool === 'home' || cur.activeTool === 'settings'
            ? tool === 'initiative'
              ? 'dice'
              : 'initiative'
            : cur.activeTool;
        if (cur.splitEnabled && cur.secondaryTool === tool && cur.activeTool === nextPrimary) {
          return;
        }
        pushHistory(cur);
        setActiveTool(nextPrimary);
        setSecondaryTool(tool);
        setSplitEnabled(true);
        return;
      }

      if (tool === 'home') {
        if (cur.activeTool === 'home' && !cur.splitEnabled) return;
        navHistoryRef.current = [];
        setCanGoBack(false);
        setActiveTool('home');
        setSplitEnabled(false);
        return;
      }

      const nextSplit = tool === 'settings' ? false : cur.splitEnabled;
      if (cur.activeTool === tool && cur.splitEnabled === nextSplit) {
        return;
      }
      pushHistory(cur);
      setActiveTool(tool);
      if (tool === 'settings') {
        setSplitEnabled(false);
      }
    },
    [pushHistory]
  );

  const toggleSplit = useCallback(() => {
    const cur = navStateRef.current;
    pushHistory(cur);
    const next = !cur.splitEnabled;
    if (next && (cur.activeTool === 'home' || cur.activeTool === 'settings')) {
      setActiveTool('initiative');
    }
    if (next && !cur.secondaryTool) {
      setSecondaryTool('dice');
    }
    setSplitEnabled(next);
  }, [pushHistory]);

  const setSecondaryToolWithHistory = useCallback(
    (tool: ToolId | null) => {
      const cur = navStateRef.current;
      if (tool === cur.secondaryTool) return;
      if (cur.splitEnabled) {
        pushHistory(cur);
      }
      setSecondaryTool(tool);
    },
    [pushHistory]
  );

  const swapSplitPanes = useCallback(() => {
    const cur = navStateRef.current;
    if (cur.activeTool === 'home' || cur.activeTool === 'settings' || !cur.secondaryTool) return;
    if (cur.activeTool === cur.secondaryTool) return;
    pushHistory(cur);
    setActiveTool(cur.secondaryTool);
    setSecondaryTool(cur.activeTool);
  }, [pushHistory]);

  const goBack = useCallback((): boolean => {
    // 1. Check LIFO modal / overlay / tool detail-view back handlers first
    const handlers = [...backHandlersRef.current].reverse();
    for (const entry of handlers) {
      if (entry.handler()) {
        if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
        return true;
      }
    }

    // 2. Pop previous navigation snapshot (previous tool, split state, or Home)
    const prev = navHistoryRef.current.pop();
    if (prev) {
      if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
      setActiveTool(prev.activeTool);
      setSecondaryTool(prev.secondaryTool);
      setSplitEnabled(prev.splitEnabled);
      setCanGoBack(navHistoryRef.current.length > 0);
      return true;
    }

    // 3. Fallback: if split is active or not on Home, step back cleanly to single pane / Home
    const cur = navStateRef.current;
    if (cur.splitEnabled) {
      if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
      setSplitEnabled(false);
      setCanGoBack(false);
      return true;
    }
    if (cur.activeTool !== 'home') {
      if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
      setActiveTool('home');
      setCanGoBack(false);
      return true;
    }

    setCanGoBack(false);
    return false;
  }, []);

  // Wire up Android hardware/gesture back button (Capacitor App) and Web popstate
  useEffect(() => {
    const onPopState = () => {
      goBack();
    };
    window.addEventListener('popstate', onPopState);

    let removed = false;
    let listenerHandle: { remove: () => Promise<void> } | null = null;

    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('backButton', () => {
        const handled = goBack();
        if (!handled) {
          CapacitorApp.minimizeApp().catch(() => {
            CapacitorApp.exitApp().catch(() => {});
          });
        }
      })
        .then((handle) => {
          if (removed) {
            handle.remove().catch(() => {});
          } else {
            listenerHandle = handle;
          }
        })
        .catch(() => {
          // ignore if App plugin unavailable
        });
    }

    return () => {
      removed = true;
      window.removeEventListener('popstate', onPopState);
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [goBack]);

  // Timer actions
  const startOrToggleTimer = useCallback((id: string) => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const notifId = Math.abs(
          Array.from(t.id).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
        ) % 800000 + 1000;
        if (t.running) {
          cancelNativeNotification(notifId);
          return { ...t, running: false, startedAt: null, endAt: null };
        }
        const rem = t.remainingSec <= 0 ? t.durationSec : t.remainingSec;
        const now = Date.now();
        const endAt = now + rem * 1000;
        scheduleNativeNotification({
          id: notifId,
          title: `Timer Complete: ${t.label}`,
          body: 'Countdown finished in Mult-eClass.',
          at: new Date(endAt),
          vibrate: t.vibrateOnComplete ?? true,
        });
        return { ...t, remainingSec: rem, running: true, startedAt: now, endAt, completed: false };
      })
    );
  }, []);

  const resetTimer = useCallback((id: string) => {
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const notifId = Math.abs(
          Array.from(t.id).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
        ) % 800000 + 1000;
        cancelNativeNotification(notifId);
        return { ...t, remainingSec: t.durationSec, running: false, startedAt: null, endAt: null, completed: false };
      })
    );
  }, []);

  const addTimer = useCallback((label: string, durationSec: number, vibrateOnComplete = true) => {
    const cleanLabel = sanitizeShortLabel(label) || 'Custom Timer';
    const sec = clampInt(durationSec, 5, 86400, 60);
    setTimers((prev) => [
      {
        id: makeId('tmr'),
        label: cleanLabel,
        durationSec: sec,
        remainingSec: sec,
        running: false,
        startedAt: null,
        endAt: null,
        completed: false,
        vibrateOnComplete,
      },
      ...prev,
    ]);
  }, []);

  const toggleTimerBuzz = useCallback((id: string) => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic('light');
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextBuzz = !(t.vibrateOnComplete ?? true);
        if (t.running && t.endAt) {
          const notifId = Math.abs(
            Array.from(t.id).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
          ) % 800000 + 1000;
          scheduleNativeNotification({
            id: notifId,
            title: `Timer Complete: ${t.label}`,
            body: 'Countdown finished in Mult-eClass.',
            at: new Date(t.endAt),
            vibrate: nextBuzz,
          });
        }
        return { ...t, vibrateOnComplete: nextBuzz };
      })
    );
  }, []);

  const deleteTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Alarm actions
  const addAlarm = useCallback((label: string, time24: string, repeatDaily: boolean, notes?: string) => {
    const cleanLabel = sanitizeShortLabel(label) || 'Session Reminder';
    const cleanNotes = sanitizeShortLabel(notes || '', 140);
    const notificationId = Math.floor(Math.random() * 800000) + 100000;
    const newAlarm: RealLifeAlarm = {
      id: makeId('alm'),
      label: cleanLabel,
      time24,
      enabled: true,
      repeatDaily,
      notes: cleanNotes,
      notificationId,
    };
    setAlarms((prev) => [...prev, newAlarm].sort((a, b) => a.time24.localeCompare(b.time24)));
    scheduleNativeNotification({
      id: notificationId,
      title: `Alarm: ${cleanLabel}`,
      body: cleanNotes || `Scheduled for ${time24}`,
      at: nextAlarmDate(time24),
    });
  }, []);

  const toggleAlarm = useCallback((id: string) => {
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const nextEnabled = !a.enabled;
        if (nextEnabled) {
          scheduleNativeNotification({
            id: a.notificationId,
            title: `Alarm: ${a.label}`,
            body: a.notes || `Scheduled for ${a.time24}`,
            at: nextAlarmDate(a.time24),
          });
        } else {
          cancelNativeNotification(a.notificationId);
        }
        return { ...a, enabled: nextEnabled, triggeredToday: undefined };
      })
    );
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target) cancelNativeNotification(target.notificationId);
      return prev.filter((a) => a.id !== id);
    });
  }, []);

  // Initiative actions
  const addCombatant = useCallback((c: Omit<Combatant, 'id'>) => {
    const newItem: Combatant = {
      ...c,
      id: makeId('cmb'),
      name: sanitizeShortLabel(c.name) || 'Combatant',
      maxHp: clampInt(c.maxHp, 1, 9999, 10),
      currentHp: clampInt(c.currentHp, 0, 9999, 10),
      tempHp: clampInt(c.tempHp, 0, 9999, 0),
      totalDamageTaken: clampInt(c.totalDamageTaken, 0, 99999, 0),
      ac: clampInt(c.ac, 1, 40, 10),
      initiative: clampInt(c.initiative, -10, 50, 10),
    };
    setCombatants((prev) =>
      [...prev, newItem].sort((a, b) => b.initiative - a.initiative || b.dexMod - a.dexMod)
    );
  }, []);

  const applyDamageOrHeal = useCallback((id: string, amount: number, mode: 'damage' | 'heal' | 'temp') => {
    const amt = clampInt(amount, 0, 9999, 0);
    if (amt <= 0) return;
    if (settingsRef.current.hapticsEnabled) triggerHaptic('medium');
    setCombatants((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (mode === 'temp') {
          return { ...c, tempHp: Math.max(c.tempHp, amt) };
        }
        if (mode === 'heal') {
          return { ...c, currentHp: Math.min(c.maxHp, c.currentHp + amt) };
        }
        // Damage: absorbs temp HP first, subtracts remainder from current HP, and adds full hit to totalDamageTaken
        let remDmg = amt;
        let nextTemp = c.tempHp;
        if (nextTemp > 0) {
          const absorbed = Math.min(nextTemp, remDmg);
          nextTemp -= absorbed;
          remDmg -= absorbed;
        }
        const nextHp = Math.max(0, c.currentHp - remDmg);
        return {
          ...c,
          tempHp: nextTemp,
          currentHp: nextHp,
          totalDamageTaken: c.totalDamageTaken + amt,
        };
      })
    );
  }, []);

  const toggleCondition = useCallback((id: string, condition: string) => {
    setCombatants((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const has = c.conditions.includes(condition);
        return {
          ...c,
          conditions: has ? c.conditions.filter((x) => x !== condition) : [...c.conditions, condition],
        };
      })
    );
  }, []);

  const removeCombatant = useCallback((id: string) => {
    setCombatants((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const sortCombatants = useCallback(() => {
    setCombatants((prev) =>
      [...prev].sort((a, b) => b.initiative - a.initiative || b.dexMod - a.dexMod)
    );
    setTurnIndex(0);
  }, []);

  const nextTurn = useCallback(() => {
    setCombatants((prev) => {
      if (prev.length === 0) return prev;
      setTurnIndex((ti) => {
        if (ti + 1 >= prev.length) {
          setRound((r) => r + 1);
          return 0;
        }
        return ti + 1;
      });
      return prev;
    });
  }, []);

  const prevTurn = useCallback(() => {
    setCombatants((prev) => {
      if (prev.length === 0) return prev;
      setTurnIndex((ti) => {
        if (ti - 1 < 0) {
          setRound((r) => Math.max(1, r - 1));
          return prev.length - 1;
        }
        return ti - 1;
      });
      return prev;
    });
  }, []);

  const resetCombat = useCallback(() => {
    setCombatants([]);
    setRound(1);
    setTurnIndex(0);
  }, []);

  const sendMonsterToInitiative = useCallback(
    (m: MonsterEntry) => {
      const dexMod = Math.floor((m.dex - 10) / 2);
      const rolledInit = Math.floor(Math.random() * 20) + 1 + dexMod;
      addCombatant({
        name: m.name,
        initiative: rolledInit,
        dexMod,
        maxHp: m.hp,
        currentHp: m.hp,
        tempHp: 0,
        totalDamageTaken: 0,
        ac: m.ac,
        conditions: [],
        isPlayer: false,
        notes: `CR ${m.cr} • ${m.speed}`,
        monsterId: m.id,
      });
      showToast('Added to Initiative', `${m.name} (Init ${rolledInit}, HP ${m.hp}, AC ${m.ac})`);
    },
    [addCombatant, showToast]
  );

  const saveCurrentPartyPreset = useCallback(
    (name: string) => {
      const cleanName = sanitizeShortLabel(name) || 'Saved Party';
      const players = combatants.filter((c) => c.isPlayer);
      if (players.length === 0) return;
      const preset: PartyPreset = {
        id: makeId('pty'),
        name: cleanName,
        members: players.map((p) => ({
          name: p.name,
          dexMod: p.dexMod,
          maxHp: p.maxHp,
          currentHp: p.maxHp,
          tempHp: 0,
          ac: p.ac,
          isPlayer: true,
          notes: p.notes,
        })),
      };
      setPartyPresets((prev) => [preset, ...prev]);
      showToast('Party Saved', `Saved "${cleanName}" (${players.length} members).`);
    },
    [combatants, showToast]
  );

  const loadPartyPreset = useCallback(
    (presetId: string) => {
      const preset = partyPresets.find((p) => p.id === presetId);
      if (!preset) return;
      const additions: Combatant[] = preset.members.map((m) => ({
        ...m,
        id: makeId('cmb'),
        initiative: Math.floor(Math.random() * 20) + 1 + m.dexMod,
        totalDamageTaken: 0,
        conditions: [],
      }));
      setCombatants((prev) =>
        [...prev, ...additions].sort((a, b) => b.initiative - a.initiative || b.dexMod - a.dexMod)
      );
      showToast('Party Loaded', `Added ${additions.length} heroes from "${preset.name}".`);
    },
    [partyPresets, showToast]
  );

  const deletePartyPreset = useCallback((presetId: string) => {
    setPartyPresets((prev) => prev.filter((p) => p.id !== presetId));
  }, []);

  // Notes actions
  const saveNote = useCallback((note: NoteEntry) => {
    const cleanDrawing = note.drawing
      ? {
          width: clampInt(note.drawing.width, 400, 4800, 1200),
          height: clampInt(note.drawing.height, 300, 3600, 900),
          strokes: Array.isArray(note.drawing.strokes)
            ? note.drawing.strokes.slice(-500).map((s) => ({
                id: sanitizeShortLabel(s.id, 40) || makeId('stk'),
                tool: s.tool === 'eraser' ? ('eraser' as const) : ('pen' as const),
                color: /^#[0-9a-fA-F]{3,8}$/.test(s.color) ? s.color : '#ffffff',
                size: clampInt(s.size, 1, 80, 4),
                points: Array.isArray(s.points)
                  ? s.points
                      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
                      .slice(0, 2000)
                      .map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }))
                  : [],
              }))
            : [],
        }
      : undefined;

    const clean: NoteEntry = {
      ...note,
      title: sanitizeShortLabel(note.title, 100) || 'Untitled Note',
      folder: sanitizeShortLabel(note.folder, 40) || 'Campaign',
      tags: note.tags.map((t) => sanitizeShortLabel(t, 24)).filter(Boolean).slice(0, 8),
      content: sanitizeText(note.content, 40000),
      kind: note.kind === 'quick' || note.kind === 'drawing' ? note.kind : 'normal',
      drawing: cleanDrawing,
      updatedAt: Date.now(),
    };
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === clean.id);
      return exists ? prev.map((n) => (n.id === clean.id ? clean : n)) : [clean, ...prev];
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Dice actions
  const addDiceRoll = useCallback((rec: DiceRollRecord) => {
    if (settingsRef.current.hapticsEnabled) triggerHaptic(rec.isCrit ? 'heavy' : 'light');
    setDiceHistory((prev) => [rec, ...prev].slice(0, 60));
  }, []);

  const clearDiceHistory = useCallback(() => setDiceHistory([]), []);

  const addDiceMacro = useCallback((label: string, formula: string) => {
    const cleanLabel = sanitizeShortLabel(label, 30) || 'Roll';
    const cleanFormula = sanitizeShortLabel(formula, 40);
    if (!cleanFormula) return;
    setDiceMacros((prev) => [...prev, { id: makeId('mac'), label: cleanLabel, formula: cleanFormula }]);
  }, []);

  const deleteDiceMacro = useCallback((id: string) => {
    setDiceMacros((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const toggleBookmark = useCallback((key: string) => {
    setBookmarks((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }, []);

  // Custom Content actions
  const saveCustomObject = useCallback(
    (
      obj: Omit<CustomObject, 'id' | 'createdAt' | 'updatedAt'> & {
        id?: string;
        createdAt?: number;
      }
    ): CustomObject => {
      const now = Date.now();
      const cleanFields: Record<string, string> = {};
      if (obj.fields && typeof obj.fields === 'object') {
        for (const [k, v] of Object.entries(obj.fields)) {
          const cleanKey = sanitizeShortLabel(k, 32);
          const cleanVal = sanitizeShortLabel(String(v ?? ''), 200);
          if (cleanKey && cleanVal) {
            cleanFields[cleanKey] = cleanVal;
          }
        }
      }
      const clean: CustomObject = {
        id: obj.id || makeId('obj'),
        type: obj.type,
        name: sanitizeShortLabel(obj.name, 100) || `Custom ${obj.type}`,
        description: sanitizeText(obj.description || '', 8000),
        fields: cleanFields,
        tags: (obj.tags ?? []).map((t) => sanitizeShortLabel(t, 24)).filter(Boolean).slice(0, 8),
        createdAt: obj.createdAt ?? now,
        updatedAt: now,
        source: obj.source ?? 'created',
      };
      setCustomObjects((prev) => {
        const exists = prev.some((o) => o.id === clean.id);
        return exists ? prev.map((o) => (o.id === clean.id ? clean : o)) : [clean, ...prev];
      });
      return clean;
    },
    []
  );

  const deleteCustomObject = useCallback((id: string) => {
    setCustomObjects((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const sendObjectToQrGenerator = useCallback(
    (obj: Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'>) => {
      setQrGeneratorDraft({
        type: obj.type,
        name: obj.name,
        description: obj.description,
        fields: { ...obj.fields },
        tags: [...(obj.tags ?? [])],
      });
      openTool('qr-generator', 1);
    },
    [openTool]
  );

  // Vault actions
  const addVaultItem = useCallback(
    async (input: {
      title: string;
      category: VaultCategory;
      dataUrl: string;
      mimeType?: string;
      notes?: string;
      tags?: string[];
      qrPayload?: string;
      linkedObjectType?: CustomObjectType;
    }): Promise<VaultItem> => {
      const id = makeId('vlt');
      await saveVaultMedia(id, input.dataUrl);
      const item: VaultItem = {
        id,
        title: sanitizeShortLabel(input.title, 100) || 'Saved Capture',
        category: input.category,
        notes: sanitizeText(input.notes || '', 2000),
        tags: (input.tags ?? []).map((t) => sanitizeShortLabel(t, 24)).filter(Boolean).slice(0, 8),
        mimeType: input.mimeType || 'image/jpeg',
        createdAt: Date.now(),
        qrPayload: input.qrPayload ? sanitizeText(input.qrPayload, 4000) : undefined,
        linkedObjectType: input.linkedObjectType,
      };
      setVaultItems((prev) => [item, ...prev]);
      return item;
    },
    []
  );

  const updateVaultItem = useCallback(
    (id: string, patch: Partial<Pick<VaultItem, 'title' | 'category' | 'notes' | 'tags'>>) => {
      setVaultItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            title: patch.title !== undefined ? sanitizeShortLabel(patch.title, 100) || item.title : item.title,
            category: patch.category ?? item.category,
            notes: patch.notes !== undefined ? sanitizeText(patch.notes, 2000) : item.notes,
            tags:
              patch.tags !== undefined
                ? patch.tags.map((t) => sanitizeShortLabel(t, 24)).filter(Boolean).slice(0, 8)
                : item.tags,
          };
        })
      );
    },
    []
  );

  const deleteVaultItem = useCallback(async (id: string): Promise<void> => {
    setVaultItems((prev) => prev.filter((v) => v.id !== id));
    await deleteVaultMedia(id);
  }, []);

  const runningTimersCount = timers.filter((t) => t.running).length;
  const activeAlarmsCount = alarms.filter((a) => a.enabled).length;

  return (
    <AppContext.Provider
      value={{
        activeTool,
        secondaryTool,
        splitEnabled,
        isLandscape,
        homeSearchQuery,
        setHomeSearchQuery,
        openTool,
        toggleSplit,
        setSecondaryTool: setSecondaryToolWithHistory,
        swapSplitPanes,
        goBack,
        canGoBack,
        registerBackHandler,
        settings,
        updateSettings,
        togglePinTool,
        resetSettings,
        increaseUiScale,
        decreaseUiScale,
        toggleKeepScreenAwake,
        timers,
        startOrToggleTimer,
        resetTimer,
        addTimer,
        toggleTimerBuzz,
        deleteTimer,
        runningTimersCount,
        alarms,
        addAlarm,
        toggleAlarm,
        deleteAlarm,
        activeAlarmsCount,
        combatants,
        round,
        turnIndex,
        setCombatants,
        addCombatant,
        applyDamageOrHeal,
        toggleCondition,
        removeCombatant,
        sortCombatants,
        nextTurn,
        prevTurn,
        resetCombat,
        sendMonsterToInitiative,
        partyPresets,
        saveCurrentPartyPreset,
        loadPartyPreset,
        deletePartyPreset,
        notes,
        saveNote,
        deleteNote,
        diceHistory,
        diceMacros,
        addDiceRoll,
        clearDiceHistory,
        addDiceMacro,
        deleteDiceMacro,
        bookmarks,
        toggleBookmark,
        customObjects,
        saveCustomObject,
        deleteCustomObject,
        qrGeneratorDraft,
        setQrGeneratorDraft,
        sendObjectToQrGenerator,
        vaultItems,
        addVaultItem,
        updateVaultItem,
        deleteVaultItem,
        toast,
        dismissToast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

/**
 * Registers a LIFO back-button handler while `active` is true (e.g., for detail views,
 * drawers, or modals) so the phone Back button closes one page level cleanly.
 */
export function useBackHandler(active: boolean, onBack: () => void): void {
  const { registerBackHandler } = useApp();
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    return registerBackHandler(() => {
      onBackRef.current();
      return true;
    });
  }, [active, registerBackHandler]);
}
