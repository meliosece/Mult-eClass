import React, { useEffect, useMemo, useState } from 'react';
import { Axe, Info, Search } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { WeaponItem } from '../types/dnd';

const PROP_TOOLTIPS: Record<string, string> = {
  finesse: 'Use your choice of Strength or Dexterity modifier for attack and damage rolls.',
  light: 'Small and easy to handle, making it ideal for two-weapon fighting.',
  heavy: 'Small and Tiny creatures have disadvantage on attack rolls with heavy weapons.',
  reach: 'Adds 5 feet to your reach when attacking and for opportunity attacks.',
  thrown: 'Can be thrown to make a ranged attack using the same ability modifier as melee.',
  'two-handed': 'Requires two hands when you attack with it.',
  versatile: 'Can be used with one or two hands; value in parentheses is two-handed damage.',
  loading: 'You can fire only one piece of ammunition per action, bonus action, or reaction.',
  ammunition: 'Requires ammunition; drawing ammo is part of the attack. Range shows (normal/long).',
  special: 'Has unusual rules governing its use (see weapon description).',
};

export const WeaponsTool: React.FC = () => {
  const [weapons, setWeapons] = useState<WeaponItem[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [activeTip, setActiveTip] = useState<string | null>(null);

  useEffect(() => {
    dataLoader.equipment().then((eq) => setWeapons(eq.weapons));
  }, []);

  const cats = ['All', 'Simple Melee', 'Simple Ranged', 'Martial Melee', 'Martial Ranged', 'Special / Setting'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return weapons.filter((w) => {
      if (cat !== 'All' && w.category !== cat) return false;
      if (
        q &&
        !w.name.toLowerCase().includes(q) &&
        !w.damageType.toLowerCase().includes(q) &&
        !w.properties.join(' ').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [weapons, search, cat]);

  const explainProp = (rawProp: string) => {
    const key = Object.keys(PROP_TOOLTIPS).find((k) => rawProp.toLowerCase().startsWith(k));
    setActiveTip(key ? `${rawProp}: ${PROP_TOOLTIPS[key]}` : rawProp);
  };

  return (
    <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
      <div className="shrink-0 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter weapons (longsword, finesse, piercing...)"
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 border ${
                cat === c ? 'neon-pill-active' : 'neon-pill'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {activeTip && (
          <div className="p-2 rounded-lg bg-secondary/15 border border-secondary/50 text-[11px] flex items-start justify-between gap-2">
            <span className="flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
              {activeTip}
            </span>
            <button onClick={() => setActiveTip(null)} className="text-muted text-xs font-bold">✕</button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.map((w) => (
          <div key={w.id} className="neon-card rounded-xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-text flex items-center gap-1.5">
                  <Axe className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{w.name}</span>
                </div>
                <div className="text-[10px] text-muted">{w.category} • {w.weight}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-xs font-extrabold text-primary">
                  {w.damage} <span className="text-secondary font-normal">{w.damageType}</span>
                </div>
                <div className="font-mono text-[10px] text-amber-400">{w.cost}</div>
              </div>
            </div>
            {w.properties.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {w.properties.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => explainProp(p)}
                    className="px-1.5 py-0.5 rounded bg-bg border border-border text-[10px] text-muted hover:text-text hover:border-secondary"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
