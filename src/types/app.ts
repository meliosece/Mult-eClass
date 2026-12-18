export type ToolId =
  | 'timers'
  | 'alarms'
  | 'initiative'
  | 'dice'
  | 'spells'
  | 'classes'
  | 'races'
  | 'feats'
  | 'backgrounds'
  | 'bestiary'
  | 'basic-shop'
  | 'magic-shop'
  | 'weapons'
  | 'armor'
  | 'generators'
  | 'notes'
  | 'multiclass'
  | 'rules'
  | 'vault'
  | 'camera'
  | 'qr-generator'
  | 'custom-content';

export type ThemeId =
  | 'purple-red'
  | 'orange-red'
  | 'purple-blue'
  | 'emerald-matrix'
  | 'gold-obsidian'
  | 'arctic-cyan'
  | 'daylight-clean';

export type DockPosition = 'bottom' | 'top' | 'left' | 'right' | 'floating' | 'hidden';

export type SplitDirection = 'vertical' | 'horizontal';

export interface ToolMeta {
  id: ToolId;
  name: string;
  shortName: string;
  subtitle: string;
  category: 'combat' | 'compendium' | 'shop' | 'utility';
  icon: string;
}

export interface CountdownTimer {
  id: string;
  label: string;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  startedAt: number | null; // epoch ms when started/resumed
  endAt: number | null; // epoch ms when it finishes
  completed: boolean;
  isPreset?: boolean;
  vibrateOnComplete?: boolean;
}

export interface RealLifeAlarm {
  id: string;
  label: string;
  time24: string; // HH:MM
  enabled: boolean;
  repeatDaily: boolean;
  triggeredToday?: string; // YYYY-MM-DD
  notes?: string;
  notificationId: number;
}

export interface Combatant {
  id: string;
  name: string;
  initiative: number;
  dexMod: number;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  totalDamageTaken: number;
  ac: number;
  conditions: string[];
  isPlayer: boolean;
  notes?: string;
  monsterId?: string;
}

export interface PartyPreset {
  id: string;
  name: string;
  members: Omit<Combatant, 'id' | 'initiative' | 'totalDamageTaken' | 'conditions'>[];
}

export type NoteKind = 'normal' | 'quick' | 'drawing';

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface DrawingStroke {
  id: string;
  tool: 'pen' | 'eraser';
  color: string;
  size: number;
  points: DrawingPoint[];
}

export interface DrawingData {
  width: number;
  height: number;
  strokes: DrawingStroke[];
}

export interface NoteEntry {
  id: string;
  title: string;
  folder: string;
  tags: string[];
  content: string;
  updatedAt: number;
  pinned?: boolean;
  kind?: NoteKind;
  drawing?: DrawingData;
}

export interface DiceRollRecord {
  id: string;
  formula: string;
  mode: 'normal' | 'advantage' | 'disadvantage';
  total: number;
  breakdown: string;
  isCrit?: boolean;
  isFumble?: boolean;
  timestamp: number;
}

export interface DiceMacro {
  id: string;
  label: string;
  formula: string;
}

export type CustomObjectType =
  | 'item'
  | 'creature'
  | 'spell'
  | 'feature'
  | 'ability'
  | 'note';

export interface CustomObject {
  id: string;
  type: CustomObjectType;
  name: string;
  description: string;
  fields: Record<string, string>;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  source?: 'created' | 'qr-import';
}

export type VaultCategory = 'character-sheet' | 'map' | 'handout' | 'qr-code' | 'other';

export interface VaultItem {
  id: string;
  title: string;
  category: VaultCategory;
  notes: string;
  tags: string[];
  mimeType: string;
  createdAt: number;
  qrPayload?: string;
  linkedObjectType?: CustomObjectType;
}

export interface AppSettings {
  theme: ThemeId;
  toolOrder: ToolId[];
  sortToolsAlphabetically: boolean;
  hiddenTools: ToolId[];
  pinnedTools: ToolId[];
  dockPosition: DockPosition;
  gridColumns: 3 | 4;
  splitDirection: SplitDirection;
  splitRatio: number; // 20 - 80 (%)
  hapticsEnabled: boolean;
  soundAlertsEnabled: boolean;
  landscapeFullscreen: boolean;
  toolScale: number; // 70 - 140 (%)
  hideToolDescriptions: boolean;
  landscapeDockCollapsed: boolean;
  keepScreenAwake: boolean;
}
