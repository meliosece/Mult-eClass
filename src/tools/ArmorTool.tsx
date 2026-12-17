import React, { useEffect, useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { ArmorItem } from '../types/dnd';

export const ArmorTool: React.FC = () => {
  const [armor, setArmor] = useState<ArmorItem[]>([]);
  const [cat, setCat] = useState('All');
  const [dexMod, setDexMod] = useState(2);
  const [withShield, setWithShield] = useState(false);

  useEffect(() => {
    dataLoader.equipment().then((eq) => setArmor(eq.armor));
  }, []);

  const cats = ['All', 'Light', 'Medium', 'Heavy', 'Shield'];

  const filtered = useMemo(() => {
    return armor.filter((a) => cat === 'All' || a.category === cat);
  }, [armor, cat]);

  const calcAc = (a: ArmorItem): number => {
    if (a.category === 'Shield') return a.baseAc;
    const appliedDex = a.dexCap === null ? dexMod : a.dexCap === 0 ? 0 : Math.min(dexMod, a.dexCap);
    return a.baseAc + appliedDex + (withShield ? 2 : 0);
  };

  return (
    <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden">
      {/* Live AC Calculator Strip */}
      <div className="shrink-0 neon-card rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-primary flex items-center gap-1.5">
            <Shield className="w-4 h-4" /> Live AC Calculator
          </span>
          <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
            <input
              type="checkbox"
              checked={withShield}
              onChange={(e) => setWithShield(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            +2 Shield
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">DEX Modifier:</span>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setDexMod((d) => Math.max(-3, d - 1))} className="w-6 h-6 rounded neon-pill font-bold">-</button>
            <span className="font-mono font-extrabold text-secondary w-7 text-center">
              {dexMod >= 0 ? `+${dexMod}` : dexMod}
            </span>
            <button onClick={() => setDexMod((d) => Math.min(6, d + 1))} className="w-6 h-6 rounded neon-pill font-bold">+</button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 border ${
                cat === c ? 'neon-pill-active' : 'neon-pill'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Armor Rows */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.map((a) => (
          <div key={a.id} className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-text">{a.name}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-surface-2 text-secondary font-semibold">
                  {a.category}
                </span>
              </div>
              <div className="text-[10px] text-muted">
                Rule: {a.acDisplay} • {a.weight} • <span className="text-amber-400 font-mono">{a.cost}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {a.strengthReq > 0 && (
                  <span className="text-primary font-mono">Req STR {a.strengthReq}</span>
                )}
                {a.stealthDisadvantage && (
                  <span className="text-danger font-semibold">Stealth Disadv.</span>
                )}
                <span className="text-muted">Don {a.donTime} / Doff {a.doffTime}</span>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-bg border border-primary/50 text-center shrink-0">
              <div className="text-[9px] uppercase text-muted">AC</div>
              <div className="font-mono text-lg font-extrabold text-primary">
                {a.category === 'Shield' ? `+${a.baseAc}` : calcAc(a)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
