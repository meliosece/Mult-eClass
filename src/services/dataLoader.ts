import { assertLocalAssetPath, safeJsonParse } from './security';
import {
  BackgroundEntry,
  ClassEntry,
  EquipmentBundle,
  ExtraEntry,
  FeatEntry,
  MagicItem,
  MonsterEntry,
  RaceEntry,
  Spell,
} from '../types/dnd';

const cache = new Map<string, Promise<unknown>>();

function loadLocalJson<T>(relativePath: string, fallback: T): Promise<T> {
  const safePath = assertLocalAssetPath(relativePath);
  if (cache.has(safePath)) {
    return cache.get(safePath) as Promise<T>;
  }
  const promise = fetch(safePath)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed loading ${safePath}: ${res.status}`);
      return res.text();
    })
    .then((txt) => safeJsonParse<T>(txt, fallback))
    .catch(() => fallback);
  cache.set(safePath, promise);
  return promise;
}

export const dataLoader = {
  spells: () => loadLocalJson<Spell[]>('./data/spells.json', []),
  classes: () => loadLocalJson<ClassEntry[]>('./data/classes.json', []),
  races: () => loadLocalJson<RaceEntry[]>('./data/races.json', []),
  feats: () => loadLocalJson<FeatEntry[]>('./data/feats.json', []),
  backgrounds: () => loadLocalJson<BackgroundEntry[]>('./data/backgrounds.json', []),
  magicItems: () => loadLocalJson<MagicItem[]>('./data/magic_items.json', []),
  equipment: () =>
    loadLocalJson<EquipmentBundle>('./data/equipment.json', {
      weapons: [],
      armor: [],
      shopItems: [],
    }),
  bestiary: () => loadLocalJson<MonsterEntry[]>('./data/bestiary.json', []),
  extras: () => loadLocalJson<ExtraEntry[]>('./data/extras.json', []),
  manifest: () => loadLocalJson<Record<string, unknown>>('./data/manifest.json', {}),
};
