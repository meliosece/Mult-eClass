import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, Users } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { RaceEntry } from '../types/dnd';
import { useBackHandler } from '../state/AppContext';

const CATS = ['All', 'Core Lineage', 'Sourcebook Variant', 'Unearthed Arcana', 'Partnered / Homebrew'];

export const RacesTool: React.FC = () => {
  const [races, setRaces] = useState<RaceEntry[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('Core Lineage');
  const [selected, setSelected] = useState<RaceEntry | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.races().then(setRaces);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return races.filter((r) => {
      if (cat !== 'All' && r.category !== cat) return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.traits.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [races, search, cat]);

  if (selected) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> All Races
        </button>
        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-[11px] text-secondary">{selected.category} • {selected.source}</div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-bg/70 p-2.5 rounded-lg border border-border text-[11px]">
            <div><strong className="text-muted">ASI:</strong> {selected.abilityScoreIncrease}</div>
            <div><strong className="text-muted">Size:</strong> {selected.size}</div>
            <div><strong className="text-muted">Speed:</strong> {selected.speed}</div>
            {selected.darkvision && <div><strong className="text-muted">Darkvision:</strong> {selected.darkvision}</div>}
          </div>
          {selected.subraces && selected.subraces.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-secondary">Subraces &amp; Variants</div>
              <div className="flex flex-wrap gap-1">
                {selected.subraces.map((sr, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-secondary/15 border border-secondary/40 text-[10px] font-semibold">
                    {sr.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="text-xs leading-relaxed whitespace-pre-line text-text/95">
            {selected.traits}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
      <div className="shrink-0 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${races.length} 5e14 races & lineages...`}
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {CATS.map((c) => (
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
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.slice(0, 120).map((r) => (
          <button
            key={r.id}
            onClick={() => setSelected(r)}
            className="w-full text-left neon-card rounded-xl p-2.5 space-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text flex items-center gap-1.5 truncate">
                <Users className="w-3.5 h-3.5 text-primary shrink-0" />
                {r.name}
              </span>
              <span className="text-[10px] text-secondary shrink-0">
                {r.subraces && r.subraces.length > 0 ? `${r.subraces.length} variants` : r.category}
              </span>
            </div>
            <div className="text-[10px] text-muted truncate">{r.abilityScoreIncrease}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
