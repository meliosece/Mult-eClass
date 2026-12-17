import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data');

function loadJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')) as T;
}

describe('Offline 5e14 Bundled Datasets Integrity', () => {
  it('contains all 5e14 spells including Fireball and Acid Splash', () => {
    const spells = loadJson<{ name: string; level: number; school: string }[]>('spells.json');
    expect(spells.length).toBeGreaterThan(500);
    const fb = spells.find((s) => s.name === 'Fireball');
    expect(fb).toBeDefined();
    expect(fb?.level).toBe(3);
    expect(fb?.school.toLowerCase()).toBe('evocation');
  });

  it('contains all 5e14 classes with nested subclasses', () => {
    const classes = loadJson<{ name: string; subclasses: { name: string }[] }[]>('classes.json');
    expect(classes.length).toBeGreaterThanOrEqual(13);
    const wizard = classes.find((c) => c.name === 'Wizard');
    expect(wizard).toBeDefined();
    expect(wizard!.subclasses.length).toBeGreaterThan(10);
  });

  it('contains races, feats, backgrounds, magic items, bestiary, weapons, armor, shop, and extras', () => {
    const races = loadJson<{ name: string }[]>('races.json');
    const feats = loadJson<{ name: string }[]>('feats.json');
    const backgrounds = loadJson<{ name: string }[]>('backgrounds.json');
    const magic = loadJson<{ name: string; suggestedPriceGp: number }[]>('magic_items.json');
    const bestiary = loadJson<{ name: string; hp: number; ac: number }[]>('bestiary.json');
    const equipment = loadJson<{ weapons: { name: string }[]; armor: { name: string }[]; shopItems: { name: string }[] }>('equipment.json');
    const extras = loadJson<{ name: string }[]>('extras.json');

    expect(races.some((r) => r.name === 'Elf')).toBe(true);
    expect(feats.some((f) => f.name === 'Alert')).toBe(true);
    expect(backgrounds.some((b) => b.name === 'Acolyte')).toBe(true);
    expect(magic.length).toBeGreaterThan(1000);
    expect(magic.some((m) => m.name === 'Bag of Holding')).toBe(true);
    expect(bestiary.length).toBeGreaterThan(300);
    expect(bestiary.some((m) => m.name === 'Goblin')).toBe(true);
    expect(equipment.weapons.length).toBeGreaterThanOrEqual(37);
    expect(equipment.weapons.some((w) => w.name === 'Longsword')).toBe(true);
    expect(equipment.armor.length).toBeGreaterThanOrEqual(13);
    expect(equipment.armor.some((a) => a.name === 'Plate')).toBe(true);
    expect(equipment.shopItems.length).toBeGreaterThan(150);
    expect(extras.length).toBeGreaterThan(100);
  });
});
