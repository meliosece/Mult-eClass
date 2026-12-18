import { CustomObject, CustomObjectType } from '../types/app';
import { sanitizeShortLabel, sanitizeText } from './security';

export interface ObjectFieldDef {
  key: string;
  tag: string;
  label: string;
  placeholder: string;
  options?: string[];
}

export interface CustomObjectSchema {
  type: CustomObjectType;
  label: string;
  pluralLabel: string;
  subtitle: string;
  fields: ObjectFieldDef[];
}

export const CUSTOM_OBJECT_TYPES: CustomObjectType[] = [
  'item',
  'creature',
  'spell',
  'feature',
  'ability',
  'note',
];

export const CUSTOM_OBJECT_SCHEMAS: Record<CustomObjectType, CustomObjectSchema> = {
  item: {
    type: 'item',
    label: 'Item',
    pluralLabel: 'Items',
    subtitle: 'Weapons, gear, magic items & treasure',
    fields: [
      { key: 'category', tag: 'CAT', label: 'Item Type', placeholder: 'Weapon, Wondrous Item, Potion...' },
      {
        key: 'rarity',
        tag: 'RARITY',
        label: 'Rarity',
        placeholder: 'Rare',
        options: ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact'],
      },
      { key: 'cost', tag: 'COST', label: 'Cost / Value', placeholder: '500 gp' },
      { key: 'attunement', tag: 'ATTUNE', label: 'Attunement', placeholder: 'No / Yes (by spellcaster)' },
      { key: 'properties', tag: 'PROPS', label: 'Properties / Damage', placeholder: '1d8 slashing + 2d6 fire, Finesse' },
    ],
  },
  creature: {
    type: 'creature',
    label: 'Creature',
    pluralLabel: 'Creatures',
    subtitle: 'Custom monsters, NPCs & bosses',
    fields: [
      {
        key: 'size',
        tag: 'SIZE',
        label: 'Size',
        placeholder: 'Medium',
        options: ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'],
      },
      { key: 'creatureType', tag: 'CTYPE', label: 'Creature Type', placeholder: 'Undead, Fiend, Humanoid...' },
      { key: 'cr', tag: 'CR', label: 'Challenge Rating', placeholder: '5' },
      { key: 'ac', tag: 'AC', label: 'Armor Class', placeholder: '16' },
      { key: 'hp', tag: 'HP', label: 'Hit Points', placeholder: '85' },
      { key: 'speed', tag: 'SPEED', label: 'Speed', placeholder: '30 ft., fly 60 ft.' },
      { key: 'stats', tag: 'STATS', label: 'Stats (STR/DEX/CON/INT/WIS/CHA)', placeholder: '16/14/15/10/12/14' },
    ],
  },
  spell: {
    type: 'spell',
    label: 'Spell',
    pluralLabel: 'Spells',
    subtitle: 'Homebrew spells & cantrips',
    fields: [
      {
        key: 'level',
        tag: 'LEVEL',
        label: 'Spell Level',
        placeholder: '3',
        options: ['Cantrip', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
      },
      {
        key: 'school',
        tag: 'SCHOOL',
        label: 'School',
        placeholder: 'Evocation',
        options: [
          'Abjuration',
          'Conjuration',
          'Divination',
          'Enchantment',
          'Evocation',
          'Illusion',
          'Necromancy',
          'Transmutation',
        ],
      },
      { key: 'castingTime', tag: 'TIME', label: 'Casting Time', placeholder: '1 action' },
      { key: 'range', tag: 'RANGE', label: 'Range', placeholder: '60 feet' },
      { key: 'components', tag: 'COMP', label: 'Components', placeholder: 'V, S, M (a pinch of ash)' },
      { key: 'duration', tag: 'DUR', label: 'Duration', placeholder: 'Concentration, up to 1 minute' },
      { key: 'classes', tag: 'CLASSES', label: 'Classes', placeholder: 'Wizard, Sorcerer' },
    ],
  },
  feature: {
    type: 'feature',
    label: 'Feature',
    pluralLabel: 'Features',
    subtitle: 'Class features, feats & racial traits',
    fields: [
      { key: 'source', tag: 'SRC', label: 'Class / Origin', placeholder: 'Fighter (Level 3) / Custom Feat' },
      { key: 'prerequisite', tag: 'PREREQ', label: 'Prerequisite', placeholder: 'None / STR 13+' },
      { key: 'usage', tag: 'USE', label: 'Uses / Recharge', placeholder: 'Proficiency Bonus / Long Rest' },
    ],
  },
  ability: {
    type: 'ability',
    label: 'Ability',
    pluralLabel: 'Abilities',
    subtitle: 'Special actions, reactions & powers',
    fields: [
      { key: 'activation', tag: 'ACT', label: 'Activation', placeholder: 'Bonus Action / Reaction / Passive' },
      { key: 'range', tag: 'RANGE', label: 'Range / Area', placeholder: '30 ft. cone' },
      { key: 'save', tag: 'SAVE', label: 'Save / DC', placeholder: 'DEX DC 15' },
      { key: 'effect', tag: 'DMG', label: 'Damage / Effect', placeholder: '3d6 lightning + stunned' },
    ],
  },
  note: {
    type: 'note',
    label: 'Handout / Note',
    pluralLabel: 'Handouts & Notes',
    subtitle: 'Lore cards, clues & quest briefs',
    fields: [
      { key: 'folder', tag: 'FOLDER', label: 'Category', placeholder: 'Campaign / Lore / Quest' },
      { key: 'author', tag: 'AUTHOR', label: 'Author / Sender', placeholder: 'Archmage Kaelen' },
    ],
  },
};

const TAG_TO_TYPE: Record<string, CustomObjectType> = {
  item: 'item',
  magicitem: 'item',
  weapon: 'item',
  armor: 'item',
  creature: 'creature',
  monster: 'creature',
  npc: 'creature',
  spell: 'spell',
  feature: 'feature',
  feat: 'feature',
  trait: 'feature',
  ability: 'ability',
  action: 'ability',
  power: 'ability',
  note: 'note',
  handout: 'note',
  lore: 'note',
};

function escapeTagValue(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/\r\n/g, '\n')
    .replace(/\n/g, '\\n');
}

function unescapeTagValue(val: string): string {
  let out = '';
  for (let i = 0; i < val.length; i++) {
    const ch = val[i];
    if (ch === '\\' && i + 1 < val.length) {
      const next = val[i + 1];
      if (next === 'n') {
        out += '\n';
      } else {
        out += next;
      }
      i++;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Encodes a CustomObject into the Mult-eClass tagged QR payload format:
 * [MEC:V1][TYPE:item][NAME:...][RARITY:...][COST:...][DESC:...]
 */
export function encodeCustomObjectToQr(
  obj: Pick<CustomObject, 'type' | 'name' | 'description' | 'fields' | 'tags'>
): string {
  const schema = CUSTOM_OBJECT_SCHEMAS[obj.type] ?? CUSTOM_OBJECT_SCHEMAS.item;
  const parts: string[] = [];
  parts.push('[MEC:V1]');
  parts.push(`[TYPE:${obj.type}]`);

  const cleanName = sanitizeShortLabel(obj.name, 100);
  if (cleanName) {
    parts.push(`[NAME:${escapeTagValue(cleanName)}]`);
  }

  for (const fieldDef of schema.fields) {
    const rawVal = obj.fields?.[fieldDef.key];
    if (rawVal && rawVal.trim()) {
      parts.push(`[${fieldDef.tag}:${escapeTagValue(sanitizeShortLabel(rawVal, 160))}]`);
    }
  }

  if (obj.tags && obj.tags.length > 0) {
    const cleanTags = obj.tags.map((t) => sanitizeShortLabel(t, 24)).filter(Boolean).slice(0, 6);
    if (cleanTags.length > 0) {
      parts.push(`[TAGS:${escapeTagValue(cleanTags.join(', '))}]`);
    }
  }

  const cleanDesc = sanitizeText(obj.description || '', 1400).trim();
  if (cleanDesc) {
    parts.push(`[DESC:${escapeTagValue(cleanDesc)}]`);
  }

  return parts.join('');
}

/**
 * Extracts all embedded [TAG:VALUE] pairs from a QR string, handling escaped brackets.
 */
export function parseEmbeddedTags(raw: string): Record<string, string> {
  const tags: Record<string, string> = {};
  let i = 0;
  const len = raw.length;

  while (i < len) {
    if (raw[i] !== '[') {
      i++;
      continue;
    }
    i++; // skip '['
    let token = '';
    while (i < len && raw[i] !== ']') {
      if (raw[i] === '\\' && i + 1 < len) {
        token += raw[i] + raw[i + 1];
        i += 2;
      } else {
        token += raw[i];
        i++;
      }
    }
    if (i < len && raw[i] === ']') {
      i++; // skip ']'
      const colonIdx = token.indexOf(':');
      if (colonIdx > 0) {
        const key = token.slice(0, colonIdx).trim().toUpperCase();
        const val = unescapeTagValue(token.slice(colonIdx + 1));
        if (/^[A-Z0-9_]{1,24}$/.test(key)) {
          tags[key] = val;
        }
      }
    }
  }
  return tags;
}

export interface DecodedQrResult {
  isStructured: boolean;
  raw: string;
  tags: Record<string, string>;
  object?: Omit<CustomObject, 'id' | 'createdAt' | 'updatedAt'>;
}

/**
 * Scans a raw QR string for embedded Mult-eClass tags ([TYPE:...], [NAME:...], [DESC:...], etc.)
 * and reconstructs the full typed CustomObject when structured tags are present.
 */
export function decodeQrPayload(rawInput: string): DecodedQrResult {
  const raw = sanitizeText(rawInput || '', 4000).trim();
  const tags = parseEmbeddedTags(raw);

  const rawType = (tags.TYPE ?? '').trim().toLowerCase();
  const mappedType: CustomObjectType | undefined = TAG_TO_TYPE[rawType];

  const hasObjectSignal = Boolean(mappedType || (tags.MEC && (tags.NAME || tags.DESC)));
  if (!hasObjectSignal) {
    return { isStructured: false, raw, tags };
  }

  const type: CustomObjectType = mappedType ?? 'item';
  const schema = CUSTOM_OBJECT_SCHEMAS[type];
  const fields: Record<string, string> = {};

  const knownTags = new Set<string>(['MEC', 'TYPE', 'NAME', 'DESC', 'DESCRIPTION', 'TAGS']);
  for (const fieldDef of schema.fields) {
    knownTags.add(fieldDef.tag);
    if (tags[fieldDef.tag]) {
      fields[fieldDef.key] = sanitizeShortLabel(tags[fieldDef.tag], 160);
    }
  }

  // Also preserve any additional custom tags embedded in the QR
  for (const [k, v] of Object.entries(tags)) {
    if (!knownTags.has(k) && v.trim()) {
      fields[k.toLowerCase()] = sanitizeShortLabel(v, 160);
    }
  }

  const name = sanitizeShortLabel(tags.NAME || `Imported ${schema.label}`, 100);
  const description = sanitizeText(tags.DESC || tags.DESCRIPTION || '', 4000);
  const parsedTags = (tags.TAGS ?? '')
    .split(',')
    .map((t) => sanitizeShortLabel(t, 24))
    .filter(Boolean)
    .slice(0, 8);

  return {
    isStructured: true,
    raw,
    tags,
    object: {
      type,
      name,
      description,
      fields,
      tags: parsedTags,
      source: 'qr-import',
    },
  };
}
