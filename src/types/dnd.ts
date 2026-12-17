export interface Spell {
  id: string;
  name: string;
  level: number; // 0 = Cantrip
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  ritual: boolean;
  concentration: boolean;
  classes: string[];
  source: string;
  description: string;
  atHigherLevels?: string;
  url?: string;
}

export interface SubclassEntry {
  id: string;
  name: string;
  source: string;
  summary: string;
  content: string;
  url?: string;
}

export interface ClassEntry {
  id: string;
  name: string;
  source: string;
  hitDie: string;
  primaryAbility: string;
  savingThrows: string[];
  armorProficiencies: string;
  weaponProficiencies: string;
  multiclassPrereq: string;
  spellcastingType: 'full' | 'half' | 'third' | 'pact' | 'artificer' | 'none';
  description: string;
  tableHeaders?: string[];
  tableRows?: string[][];
  features: { name: string; level?: string; text: string }[];
  subclasses: SubclassEntry[];
  url?: string;
}

export interface SubraceEntry {
  name: string;
  traits: string;
}

export interface RaceEntry {
  id: string;
  name: string;
  category: string; // Common, Exotic, Monstrous, Setting, Lineage
  source: string;
  abilityScoreIncrease: string;
  size: string;
  speed: string;
  darkvision?: string;
  languages?: string;
  summary: string;
  traits: string;
  subraces?: SubraceEntry[];
  url?: string;
}

export interface FeatEntry {
  id: string;
  name: string;
  source: string;
  prerequisite: string;
  summary: string;
  description: string;
  url?: string;
}

export interface BackgroundEntry {
  id: string;
  name: string;
  source: string;
  skillProficiencies: string;
  toolProficiencies: string;
  languages: string;
  equipment: string;
  featureName: string;
  featureText: string;
  description: string;
  url?: string;
}

export interface MagicItem {
  id: string;
  name: string;
  itemType: string;
  rarity: string;
  attunement: string;
  suggestedPriceGp: number;
  source: string;
  description: string;
  url?: string;
}

export interface WeaponItem {
  id: string;
  name: string;
  category: 'Simple Melee' | 'Simple Ranged' | 'Martial Melee' | 'Martial Ranged' | string;
  cost: string;
  costGp: number;
  damage: string;
  damageType: string;
  weight: string;
  properties: string[];
}

export interface ArmorItem {
  id: string;
  name: string;
  category: 'Light' | 'Medium' | 'Heavy' | 'Shield' | string;
  cost: string;
  costGp: number;
  baseAc: number;
  acDisplay: string;
  dexCap: number | null; // null = unlimited, 0 = none, 2 = max +2
  strengthReq: number;
  stealthDisadvantage: boolean;
  weight: string;
  donTime: string;
  doffTime: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: string;
  cost: string;
  costGp: number;
  weight: string;
  description: string;
}

export interface MonsterAction {
  name: string;
  desc: string;
}

export interface MonsterEntry {
  id: string;
  name: string;
  size: string;
  type: string;
  subtype?: string;
  alignment: string;
  ac: number;
  acDesc?: string;
  hp: number;
  hitDice: string;
  speed: string;
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  saves?: string;
  skills?: string;
  vulnerabilities?: string;
  resistances?: string;
  immunities?: string;
  conditionImmunities?: string;
  senses?: string;
  languages?: string;
  cr: string;
  crNum: number;
  xp: number;
  source: string;
  traits: MonsterAction[];
  actions: MonsterAction[];
  bonusActions?: MonsterAction[];
  reactions?: MonsterAction[];
  legendaryActions?: MonsterAction[];
}

export interface ExtraEntry {
  id: string;
  category: string;
  name: string;
  source: string;
  content: string;
  url?: string;
}

export interface EquipmentBundle {
  weapons: WeaponItem[];
  armor: ArmorItem[];
  shopItems: ShopItem[];
}
