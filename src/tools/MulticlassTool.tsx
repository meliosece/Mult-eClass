import React, { useMemo, useState } from 'react';
import { Layers, Plus, Trash2 } from 'lucide-react';

interface ClassBuildRow {
  id: string;
  classId: string;
  level: number;
  thirdCaster: boolean; // Eldritch Knight / Arcane Trickster
}

const CLASSES_5E14: Record<
  string,
  { name: string; hitDie: number; caster: 'full' | 'half' | 'artificer' | 'pact' | 'none'; prereq: string }
> = {
  artificer: { name: 'Artificer', hitDie: 8, caster: 'artificer', prereq: 'INT 13' },
  barbarian: { name: 'Barbarian', hitDie: 12, caster: 'none', prereq: 'STR 13' },
  bard: { name: 'Bard', hitDie: 8, caster: 'full', prereq: 'CHA 13' },
  cleric: { name: 'Cleric', hitDie: 8, caster: 'full', prereq: 'WIS 13' },
  druid: { name: 'Druid', hitDie: 8, caster: 'full', prereq: 'WIS 13' },
  fighter: { name: 'Fighter', hitDie: 10, caster: 'none', prereq: 'STR 13 or DEX 13' },
  monk: { name: 'Monk', hitDie: 8, caster: 'none', prereq: 'DEX 13 & WIS 13' },
  paladin: { name: 'Paladin', hitDie: 10, caster: 'half', prereq: 'STR 13 & CHA 13' },
  ranger: { name: 'Ranger', hitDie: 10, caster: 'half', prereq: 'DEX 13 & WIS 13' },
  rogue: { name: 'Rogue', hitDie: 8, caster: 'none', prereq: 'DEX 13' },
  sorcerer: { name: 'Sorcerer', hitDie: 6, caster: 'full', prereq: 'CHA 13' },
  warlock: { name: 'Warlock', hitDie: 8, caster: 'pact', prereq: 'CHA 13' },
  wizard: { name: 'Wizard', hitDie: 6, caster: 'full', prereq: 'INT 13' },
};

// Official 5e14 Multiclass Spellcaster Slot Table (index = combined caster level 0..20)
const MULTICLASS_SLOTS: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 0, 0, 0, 0, 0, 0],
  [3, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 2, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 0, 0, 0, 0, 0, 0, 0],
  [4, 3, 2, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 0, 0, 0, 0, 0, 0],
  [4, 3, 3, 1, 0, 0, 0, 0, 0],
  [4, 3, 3, 2, 0, 0, 0, 0, 0],
  [4, 3, 3, 3, 1, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 0, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 0, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 0, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 0],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

function warlockPact(lvl: number): { slots: number; slotLevel: number } {
  if (lvl <= 0) return { slots: 0, slotLevel: 0 };
  const slots = lvl === 1 ? 1 : lvl <= 10 ? 2 : lvl <= 16 ? 3 : 4;
  const slotLevel = Math.min(5, Math.ceil(lvl / 2));
  return { slots, slotLevel };
}

export const MulticlassTool: React.FC = () => {
  const [rows, setRows] = useState<ClassBuildRow[]>([
    { id: 'c1', classId: 'paladin', level: 6, thirdCaster: false },
    { id: 'c2', classId: 'sorcerer', level: 4, thirdCaster: false },
  ]);
  const [conMod, setConMod] = useState(2);

  const calc = useMemo(() => {
    const totalLevel = rows.reduce((s, r) => s + r.level, 0);
    const profBonus = totalLevel > 0 ? Math.ceil(totalLevel / 4) + 1 : 2;
    let casterLevel = 0;
    let warlockLevels = 0;
    let avgHp = 0;

    rows.forEach((r, idx) => {
      const def = CLASSES_5E14[r.classId];
      if (!def) return;
      if (def.caster === 'full') casterLevel += r.level;
      else if (def.caster === 'half') casterLevel += Math.floor(r.level / 2);
      else if (def.caster === 'artificer') casterLevel += Math.ceil(r.level / 2);
      else if (def.caster === 'pact') warlockLevels += r.level;
      else if (r.thirdCaster && (r.classId === 'fighter' || r.classId === 'rogue')) {
        casterLevel += Math.floor(r.level / 3);
      }

      const avgGain = def.hitDie / 2 + 1;
      if (idx === 0) {
        avgHp += def.hitDie + conMod + Math.max(0, r.level - 1) * (avgGain + conMod);
      } else {
        avgHp += r.level * (avgGain + conMod);
      }
    });

    const clampedCaster = Math.min(20, Math.max(0, casterLevel));
    const slots = MULTICLASS_SLOTS[clampedCaster];
    const pact = warlockPact(warlockLevels);
    const prereqs = rows.map((r) => `${CLASSES_5E14[r.classId]?.name}: ${CLASSES_5E14[r.classId]?.prereq}`);

    return { totalLevel, profBonus, casterLevel: clampedCaster, slots, pact, avgHp, prereqs };
  }, [rows, conMod]);

  const addClass = () => {
    const unused = Object.keys(CLASSES_5E14).find((k) => !rows.some((r) => r.classId === k)) ?? 'warlock';
    setRows((prev) => [...prev, { id: `c-${Date.now()}`, classId: unused, level: 1, thirdCaster: false }]);
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-primary" /> Mult-eClass 5e14 Planner
          </h2>
          <p className="text-[10px] text-muted">
            5e14 Multiclass spell slots, Pact Magic, HP &amp; ability prerequisites
          </p>
        </div>
        <button onClick={addClass} className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Class
        </button>
      </div>

      {/* Class Rows */}
      <div className="space-y-2">
        {rows.map((row, idx) => {
          const canThird = row.classId === 'fighter' || row.classId === 'rogue';
          return (
            <div key={row.id} className="neon-card rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-muted w-6 shrink-0">
                  {idx === 0 ? '1st' : `+${idx + 1}`}
                </span>
                <select
                  value={row.classId}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, classId: e.target.value } : r))
                    )
                  }
                  className="flex-1 neon-input rounded-lg px-2 py-1 text-xs font-semibold"
                >
                  {Object.entries(CLASSES_5E14).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.name} (d{v.hitDie})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      setRows((prev) =>
                        prev.map((r) =>
                          r.id === row.id ? { ...r, level: Math.max(1, r.level - 1) } : r
                        )
                      )
                    }
                    className="w-6 h-6 rounded neon-pill text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="font-mono text-xs font-extrabold w-7 text-center text-primary">
                    L{row.level}
                  </span>
                  <button
                    onClick={() =>
                      setRows((prev) =>
                        prev.map((r) =>
                          r.id === row.id ? { ...r, level: Math.min(20, r.level + 1) } : r
                        )
                      )
                    }
                    className="w-6 h-6 rounded neon-pill text-xs font-bold"
                  >
                    +
                  </button>
                </div>
                {rows.length > 1 && (
                  <button
                    onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                    className="p-1 text-muted hover:text-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {canThird && (
                <label className="flex items-center gap-1.5 text-[11px] text-secondary pl-8 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.thirdCaster}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r) => (r.id === row.id ? { ...r, thirdCaster: e.target.checked } : r))
                      )
                    }
                    className="accent-[var(--secondary)]"
                  />
                  1/3 Caster ({row.classId === 'fighter' ? 'Eldritch Knight' : 'Arcane Trickster'})
                </label>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-1.5">
        <div className="neon-card rounded-xl p-2 text-center">
          <div className="text-[9px] uppercase text-muted">Total Lvl</div>
          <div className={`font-mono text-lg font-extrabold ${calc.totalLevel > 20 ? 'text-danger' : 'text-primary'}`}>
            {calc.totalLevel}
          </div>
        </div>
        <div className="neon-card rounded-xl p-2 text-center">
          <div className="text-[9px] uppercase text-muted">Proficiency</div>
          <div className="font-mono text-lg font-extrabold text-secondary">+{calc.profBonus}</div>
        </div>
        <div className="neon-card rounded-xl p-2 text-center">
          <div className="text-[9px] uppercase text-muted">Caster Lvl</div>
          <div className="font-mono text-lg font-extrabold text-text">{calc.casterLevel}</div>
        </div>
        <div className="neon-card rounded-xl p-2 text-center">
          <div className="text-[9px] uppercase text-muted">Avg HP</div>
          <div className="font-mono text-lg font-extrabold text-success">{calc.avgHp}</div>
        </div>
      </div>

      <div className="flex items-center justify-between neon-card rounded-xl px-3 py-2 text-xs">
        <span className="text-muted">Constitution Modifier (for Avg HP)</span>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setConMod((c) => Math.max(-3, c - 1))} className="w-6 h-6 rounded neon-pill font-bold">
            -
          </button>
          <span className="font-mono font-bold w-6 text-center">{conMod >= 0 ? `+${conMod}` : conMod}</span>
          <button onClick={() => setConMod((c) => Math.min(8, c + 1))} className="w-6 h-6 rounded neon-pill font-bold">
            +
          </button>
        </div>
      </div>

      {/* Spell Slots Grid */}
      <section className="neon-card rounded-xl p-3 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-primary">
          Combined 5e14 Spell Slots
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
          {calc.slots.map((count, i) => (
            <div
              key={i}
              className={`rounded-lg p-1.5 text-center border ${
                count > 0 ? 'bg-primary/15 border-primary/60' : 'bg-bg/50 border-border/50 opacity-45'
              }`}
            >
              <div className="text-[9px] text-muted">LVL {i + 1}</div>
              <div className="font-mono text-base font-extrabold text-text">{count}</div>
            </div>
          ))}
        </div>
        {calc.pact.slots > 0 && (
          <div className="p-2 rounded-lg bg-secondary/15 border border-secondary/50 text-xs flex items-center justify-between">
            <span className="font-bold text-secondary">Warlock Pact Magic (Short Rest)</span>
            <span className="font-mono font-extrabold text-text">
              {calc.pact.slots} × Level {calc.pact.slotLevel} slots
            </span>
          </div>
        )}
      </section>

      {/* Prerequisites */}
      <section className="neon-card rounded-xl p-3 space-y-1">
        <div className="text-xs font-bold uppercase tracking-wider text-muted">
          Multiclass Prerequisites (Need All)
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {calc.prereqs.map((p, i) => (
            <span key={i} className="px-2 py-1 rounded-md bg-bg/80 border border-border text-[11px] font-mono">
              {p}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
};
