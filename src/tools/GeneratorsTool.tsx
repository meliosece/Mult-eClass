import React, { useState } from 'react';
import { BookmarkPlus, RefreshCw, Wand2 } from 'lucide-react';
import { useApp } from '../state/AppContext';

const NAME_PARTS: Record<string, { first: string[]; second: string[] }> = {
  Human: {
    first: ['Alden', 'Rowan', 'Caelum', 'Elena', 'Marcus', 'Seraphina', 'Garrick', 'Talia', 'Dorian', 'Maren', 'Cedric', 'Nadia', 'Vance', 'Isolde'],
    second: ['Blackwood', 'Vane', 'Ashford', 'Mercer', 'Thorne', 'Ravencroft', 'Holloway', 'Sterling', 'Ward', 'Cromwell', 'Hawke', 'Dusk'],
  },
  Elf: {
    first: ['Aelar', 'Sylvar', 'Lia', 'Theren', 'Caelynn', 'Erevan', 'Naivara', 'Quarion', 'Sariel', 'Faelar', 'Xanaphia', 'Galinndan'],
    second: ['Moonwhisper', 'Amastacia', 'Siannodel', 'Starbreeze', 'Galanodel', 'Nightbreeze', 'Silverfrond', 'Holimion', 'Dawnstrider'],
  },
  Dwarf: {
    first: ['Thorin', 'Bryn', 'Dain', 'Helga', 'Barendd', 'Kathra', 'Tordek', 'Vistra', 'Orsik', 'Riswynn', 'Brottor', 'Amber'],
    second: ['Ironfist', 'Fireforge', 'Stonehelm', 'Battlehammer', 'Deepdelver', 'Frostbeard', 'Goldbreaker', 'Anvilmar', 'Coppervein'],
  },
  Tiefling: {
    first: ['Morthos', 'Kallista', 'Damakos', 'Orianna', 'Akmenos', 'Rieta', 'Kairon', 'Bryseis', 'Ekemon', 'Nemeia'],
    second: ['Vex', 'Sorrow', 'Reverence', 'Creed', 'Temerity', 'Ashborn', 'Carrion', 'Torment', 'Valor', 'Vesper'],
  },
  Dragonborn: {
    first: ['Balasar', 'Akra', 'Rhogar', 'Sora', 'Bharash', 'Mishann', 'Kriv', 'Nala', 'Torinn', 'Perra', 'Arjhan'],
    second: ['Clethtinthiallor', 'Daardendrian', 'Kerrhylon', 'Kimbatuul', 'Linxakasendalor', 'Myastan', 'Norixius', 'Turnuroth', 'Verthisathurgiesh'],
  },
  Halfling: {
    first: ['Milo', 'Bree', 'Cade', 'Lidda', 'Alton', 'Merla', 'Pippin', 'Seraphina', 'Wellby', 'Verna', 'Corrin'],
    second: ['Tealeaf', 'Brushgather', 'Goodbarrel', 'Greenbottle', 'High-hill', 'Thorngage', 'Tosscobble', 'Underbough'],
  },
  'Orc / Goblin': {
    first: ['Grom', 'Shautha', 'Dench', 'Baggi', 'Thokk', 'Emen', 'Krusk', 'Vola', 'Snarl', 'Zug', 'Skrix', 'Ruk'],
    second: ['Skullcleaver', 'Bloodtusk', 'Ironjaw', 'Ashfang', 'Bonegnaw', 'Redclaw', 'Doomhammer', 'Grimtooth'],
  },
  'Tavern / Inn': {
    first: ['The Gilded', 'The Sleeping', 'The Crimson', 'The Broken', 'The Laughing', 'The Rusty', 'The Obsidian', 'The Wandering', 'The Silver', 'The Howling'],
    second: ['Wyvern', 'Flagon', 'Lantern', 'Anvil', 'Griffon', 'Dagger', 'Beholder', 'Stag', 'Goblet', 'Kraken', 'Hearth', 'Crow'],
  },
  'Town / Keep': {
    first: ['High', 'Raven', 'Storm', 'Iron', 'Silver', 'Dusk', 'Oakhaven', 'Frost', 'Ashen', 'Bright', 'Shadow', 'Sun'],
    second: ['spire', 'watch', 'ford', 'hollow', 'reach', 'haven', 'keep', 'vale', 'crest', 'moor', 'bridge', 'gate'],
  },
};

const OCCUPATIONS = ['Blacksmith', 'Alchemist', 'Cartographer', 'Smuggler', 'Archivist', 'Bounty Hunter', 'Herbalist', 'Courier', 'Innkeeper', 'Fence', 'Temple Acolyte', 'Retired Mercenary', 'Arcane Tinkerer', 'Caravan Guard'];
const QUIRKS = ['Speaks in rapid whispers', 'Constantly flips a tarnished silver coin', 'Never makes eye contact', 'Quotes obscure proverbs', 'Laughs nervously at bad news', 'Has an arcane glowing tattoo on one wrist', 'Writes every name down in a pocket ledger', 'Smells faintly of ozone and cinnamon', 'Refers to themselves in the third person'];
const SECRETS = ['Owes a blood debt to the Thieves Guild', 'Secretly polymorphed silver dragon observer', 'Stolen signet ring hidden in their boot', 'Witnessed the Baron murdering his advisor', 'Knows a hidden tunnel under the town square', 'Cursed to never speak a direct lie', 'Works as an informant for a rival faction'];
const HOOKS = [
  'A midnight bell tolls 13 times; every shadow in the market square detaches and flees north.',
  'An injured courier collapses in the tavern clutching a sealed mithril tube humming with Evocation magic.',
  'Local miners broke into an upside-down obsidian spire buried beneath the iron vein.',
  'A wealthy noble offers 500 gp to recover a family heirloom — from a mimic pretending to be a vault door.',
  'Every potion brewed in town this week has started whispering prophecies in Abyssal.',
  'A planar rift opens above the docks, raining harmless glowing feathers and one furious elemental.',
  'The party receives invitations to a masquerade ball dated 300 years in the past.',
];
const WEATHER = [
  'Crisp starlit night, gentle breeze, clear visibility',
  'Heavy torrential rain (disadvantage on sight/hearing Perception)',
  'Thick arcane mist reducing visibility to 30 ft.',
  'Scorching sun and shimmering dry heat',
  'Biting gale winds (ranged weapon attacks at disadvantage beyond normal range)',
  'Eerie blood-moon eclipse with unnatural silence',
  'Light snowfall dusting rooftops and muffling footsteps',
];
const LOOT = [
  '3d6 gp, a velvet pouch with 2x 50 gp moonstones, and a Potion of Healing',
  '45 sp, an ornate silver dagger (25 gp), and a Spell Scroll (1st level)',
  '2d10 gp, a brass spyglass (slightly cracked), and a cryptic map fragment',
  '120 cp, 18 gp, a glowing quartz prism (worth 75 gp to a wizard), and 2 vials of Alchemist Fire',
  '5 pp, an encrypted noble signet letter, and a Potion of Climbing',
  '30 gp, a masterwork lute, and an unlabelled dark violet vial (Potion of Gaseous Form)',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const GeneratorsTool: React.FC = () => {
  const { saveNote, showToast } = useApp();
  const [raceKey, setRaceKey] = useState<string>('Human');
  const [names, setNames] = useState<string[]>(() => generateNames('Human'));
  const [npc, setNpc] = useState(() => generateNpc('Human'));
  const [dmSpark, setDmSpark] = useState(() => ({
    tavern: `${pick(NAME_PARTS['Tavern / Inn'].first)} ${pick(NAME_PARTS['Tavern / Inn'].second)}`,
    hook: pick(HOOKS),
    weather: pick(WEATHER),
    loot: pick(LOOT),
  }));

  function generateNames(key: string): string[] {
    const pool = NAME_PARTS[key] ?? NAME_PARTS.Human;
    const isCompound = key === 'Town / Keep';
    const out: string[] = [];
    for (let i = 0; i < 8; i++) {
      const f = pick(pool.first);
      const s = pick(pool.second);
      out.push(isCompound ? `${f}${s}` : `${f} ${s}`);
    }
    return out;
  }

  function generateNpc(key: string) {
    const validKey = NAME_PARTS[key] && !['Tavern / Inn', 'Town / Keep'].includes(key) ? key : 'Human';
    const pool = NAME_PARTS[validKey];
    return {
      name: `${pick(pool.first)} ${pick(pool.second)}`,
      lineage: validKey,
      occupation: pick(OCCUPATIONS),
      quirk: pick(QUIRKS),
      secret: pick(SECRETS),
    };
  }

  const refreshAllNames = (k = raceKey) => {
    setRaceKey(k);
    setNames(generateNames(k));
  };

  const saveNpcToNotes = () => {
    saveNote({
      id: `note-npc-${Date.now()}`,
      title: `NPC: ${npc.name}`,
      folder: 'NPCs',
      tags: ['npc', npc.lineage.toLowerCase()],
      content: `**Name:** ${npc.name}\n**Lineage:** ${npc.lineage}\n**Role:** ${npc.occupation}\n**Quirk:** ${npc.quirk}\n**Secret:** ${npc.secret}`,
      updatedAt: Date.now(),
    });
    showToast('Saved to Notes', `Created NPC sheet for ${npc.name}.`);
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      {/* Name Generator */}
      <section className="neon-card rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <Wand2 className="w-4 h-4" /> Quick Name Generator
          </div>
          <button
            onClick={() => refreshAllNames()}
            className="px-2.5 py-1 rounded-lg neon-btn text-xs font-semibold flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Roll 8
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {Object.keys(NAME_PARTS).map((k) => (
            <button
              key={k}
              onClick={() => refreshAllNames(k)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                raceKey === k ? 'neon-pill-active' : 'neon-pill'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {names.map((n, i) => (
            <div
              key={`${n}-${i}`}
              className="px-2.5 py-1.5 rounded-lg bg-bg/70 border border-border text-xs font-semibold text-text truncate"
            >
              {n}
            </div>
          ))}
        </div>
      </section>

      {/* Instant NPC Card */}
      <section className="neon-card rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            Instant NPC Generator
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={saveNpcToNotes}
              className="px-2 py-1 rounded-lg neon-pill text-[11px] flex items-center gap-1"
              title="Save NPC to Notes"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-success" /> Save
            </button>
            <button
              onClick={() => setNpc(generateNpc(raceKey))}
              className="px-2.5 py-1 rounded-lg neon-btn text-[11px] font-semibold flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> New NPC
            </button>
          </div>
        </div>
        <div className="bg-bg/70 border border-border rounded-lg p-2.5 space-y-1 text-xs">
          <div className="text-sm font-extrabold text-primary">
            {npc.name}{' '}
            <span className="text-[11px] font-normal text-muted">
              ({npc.lineage} {npc.occupation})
            </span>
          </div>
          <div>
            <strong className="text-muted">Quirk:</strong> {npc.quirk}
          </div>
          <div>
            <strong className="text-muted">Secret:</strong> {npc.secret}
          </div>
        </div>
      </section>

      {/* DM Quick Sparks (Tavern, Hook, Weather, Loot) */}
      <section className="neon-card rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            DM Table Sparks
          </span>
          <button
            onClick={() =>
              setDmSpark({
                tavern: `${pick(NAME_PARTS['Tavern / Inn'].first)} ${pick(NAME_PARTS['Tavern / Inn'].second)}`,
                hook: pick(HOOKS),
                weather: pick(WEATHER),
                loot: pick(LOOT),
              })
            }
            className="px-2.5 py-1 rounded-lg neon-btn text-[11px] font-semibold flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Reroll All
          </button>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="bg-bg/70 border border-border rounded-lg p-2">
            <span className="text-[10px] uppercase text-secondary font-bold block">Tavern / Landmark</span>
            <span className="font-semibold text-text">{dmSpark.tavern}</span>
          </div>
          <div className="bg-bg/70 border border-border rounded-lg p-2">
            <span className="text-[10px] uppercase text-primary font-bold block">Plot Hook</span>
            <span className="text-text/90">{dmSpark.hook}</span>
          </div>
          <div className="bg-bg/70 border border-border rounded-lg p-2">
            <span className="text-[10px] uppercase text-accent font-bold block">Weather</span>
            <span className="text-text/90">{dmSpark.weather}</span>
          </div>
          <div className="bg-bg/70 border border-border rounded-lg p-2">
            <span className="text-[10px] uppercase text-success font-bold block">Pocket Loot</span>
            <span className="text-text/90">{dmSpark.loot}</span>
          </div>
        </div>
      </section>
    </div>
  );
};
