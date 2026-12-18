import { AppSettings, ToolId, ToolMeta } from '../types/app';

export const TOOLS: ToolMeta[] = [
  {
    id: 'initiative',
    name: 'Initiative Tracker',
    shortName: 'Initiative',
    subtitle: 'Combat order, HP & dmg',
    category: 'combat',
    icon: 'Swords',
  },
  {
    id: 'dice',
    name: 'Dice Roller',
    shortName: 'Dice',
    subtitle: 'Polyhedrals & formulas',
    category: 'combat',
    icon: 'Dices',
  },
  {
    id: 'timers',
    name: 'Turn & Session Timers',
    shortName: 'Timers',
    subtitle: 'Quick cards & custom',
    category: 'utility',
    icon: 'Timer',
  },
  {
    id: 'alarms',
    name: 'Real-Life Alarms',
    shortName: 'RL Alarms',
    subtitle: 'Scheduled notifications',
    category: 'utility',
    icon: 'BellRing',
  },
  {
    id: 'spells',
    name: 'Spells 5e14',
    shortName: 'Spells',
    subtitle: 'All levels & classes',
    category: 'compendium',
    icon: 'Sparkles',
  },
  {
    id: 'classes',
    name: 'Classes & Subclasses',
    shortName: 'Classes',
    subtitle: 'Tables & archetypes',
    category: 'compendium',
    icon: 'ShieldAlert',
  },
  {
    id: 'races',
    name: 'Races & Subraces',
    shortName: 'Races',
    subtitle: 'Lineages & traits',
    category: 'compendium',
    icon: 'Users',
  },
  {
    id: 'feats',
    name: 'Feats 5e14',
    shortName: 'Feats',
    subtitle: 'Prereqs & benefits',
    category: 'compendium',
    icon: 'Award',
  },
  {
    id: 'backgrounds',
    name: 'Backgrounds',
    shortName: 'Backgrnds',
    subtitle: 'Skills, gear & features',
    category: 'compendium',
    icon: 'BookUser',
  },
  {
    id: 'bestiary',
    name: 'Bestiary',
    shortName: 'Bestiary',
    subtitle: 'Monsters & stat blocks',
    category: 'combat',
    icon: 'Skull',
  },
  {
    id: 'basic-shop',
    name: '5e14 Basic Shop',
    shortName: '5e14 Shop',
    subtitle: 'Gear, tools & coin cart',
    category: 'shop',
    icon: 'Store',
  },
  {
    id: 'magic-shop',
    name: 'Magic Items Shop',
    shortName: 'Magic Shop',
    subtitle: 'Rarities & generator',
    category: 'shop',
    icon: 'Gem',
  },
  {
    id: 'weapons',
    name: 'Weapons Table',
    shortName: 'Weapons',
    subtitle: 'Simple & martial',
    category: 'shop',
    icon: 'Axe',
  },
  {
    id: 'armor',
    name: 'Armor Table',
    shortName: 'Armor',
    subtitle: 'AC calc & don/doff',
    category: 'shop',
    icon: 'Shield',
  },
  {
    id: 'generators',
    name: 'Name & DM Generators',
    shortName: 'Generators',
    subtitle: 'Names, NPCs & hooks',
    category: 'utility',
    icon: 'Wand2',
  },
  {
    id: 'notes',
    name: 'Session Notes',
    shortName: 'Notes',
    subtitle: 'Offline campaign log',
    category: 'utility',
    icon: 'FileText',
  },
  {
    id: 'multiclass',
    name: 'Multiclass Planner',
    shortName: 'Multiclass',
    subtitle: '5e14 slots & prereqs',
    category: 'utility',
    icon: 'Layers',
  },
  {
    id: 'rules',
    name: 'Quick Rules & Extras',
    shortName: 'Rules+',
    subtitle: 'Conditions & wikidot+',
    category: 'compendium',
    icon: 'BookOpen',
  },
  {
    id: 'vault',
    name: 'Photo & QR Vault',
    shortName: 'Vault',
    subtitle: 'Sheets, maps & saved QRs',
    category: 'utility',
    icon: 'Archive',
  },
  {
    id: 'camera',
    name: 'Camera & QR Scanner',
    shortName: 'Camera',
    subtitle: 'Snap photos & decode QRs',
    category: 'utility',
    icon: 'Camera',
  },
  {
    id: 'qr-generator',
    name: 'QR Generator',
    shortName: 'QR Maker',
    subtitle: 'Encode items & objects',
    category: 'utility',
    icon: 'QrCode',
  },
  {
    id: 'custom-content',
    name: 'Custom Content',
    shortName: 'Custom',
    subtitle: 'Homebrew items, foes & QRs',
    category: 'utility',
    icon: 'Boxes',
  },
];

export const TOOL_MAP: Record<ToolId, ToolMeta> = TOOLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ToolId, ToolMeta>
);

export const DEFAULT_TOOL_ORDER: ToolId[] = TOOLS.map((t) => t.id);

export function getOrderedToolIds(
  settings: Pick<AppSettings, 'toolOrder' | 'sortToolsAlphabetically'>
): ToolId[] {
  const base = settings.toolOrder.filter((id) => Boolean(TOOL_MAP[id]));
  if (settings.sortToolsAlphabetically) {
    return [...base].sort((a, b) =>
      TOOL_MAP[a].shortName.localeCompare(TOOL_MAP[b].shortName, undefined, {
        sensitivity: 'base',
      })
    );
  }
  return base;
}

export const CONDITIONS_5E14: { name: string; summary: string }[] = [
  { name: 'Blinded', summary: 'Auto-fails sight checks. Attacks against have advantage; own attacks have disadvantage.' },
  { name: 'Charmed', summary: "Can't attack charmer; charmer has advantage on social checks against you." },
  { name: 'Concentrating', summary: 'CON save (DC 10 or half dmg) on taking damage to maintain spell.' },
  { name: 'Deafened', summary: 'Cannot hear and auto-fails any ability check requiring hearing.' },
  { name: 'Exhaustion', summary: 'Levels 1–6: Disadv checks → Half speed → Disadv atk/save → Half max HP → Speed 0 → Death.' },
  { name: 'Frightened', summary: 'Disadv on checks/attacks while source in sight; cannot willingly move closer.' },
  { name: 'Grappled', summary: 'Speed becomes 0; ends if grappler incapacitated or moved out of reach.' },
  { name: 'Incapacitated', summary: 'Cannot take actions or reactions.' },
  { name: 'Invisible', summary: 'Unseen without magic/special sense. Attacks have advantage; attacks against have disadvantage.' },
  { name: 'Paralyzed', summary: 'Incapacitated, auto-fails STR/DEX saves, attacks against have adv; hits within 5 ft are crits.' },
  { name: 'Petrified', summary: 'Turned to stone, incapacitated, resistant to all damage, immune to poison/disease.' },
  { name: 'Poisoned', summary: 'Disadvantage on attack rolls and ability checks.' },
  { name: 'Prone', summary: 'Crawl only; disadv on attacks; melee attacks within 5 ft have adv, ranged have disadv.' },
  { name: 'Restrained', summary: 'Speed 0, attacks against have adv, own attacks & DEX saves have disadvantage.' },
  { name: 'Stunned', summary: 'Incapacitated, cannot move, auto-fails STR/DEX saves, attacks against have advantage.' },
  { name: 'Unconscious', summary: 'Incapacitated, prone, drops held items, auto-fails STR/DEX saves, hits within 5 ft crit.' },
];
