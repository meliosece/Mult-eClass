import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, PlusCircle, Search, Skull } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { MonsterEntry } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

function mod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

export const BestiaryTool: React.FC = () => {
  const { sendMonsterToInitiative } = useApp();
  const [monsters, setMonsters] = useState<MonsterEntry[]>([]);
  const [search, setSearch] = useState('');
  const [crBand, setCrBand] = useState<'all' | 'low' | 'mid' | 'high' | 'epic'>('all');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selected, setSelected] = useState<MonsterEntry | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.bestiary().then(setMonsters);
  }, []);

  const types = useMemo(() => {
    const s = new Set(monsters.map((m) => m.type));
    return ['All', ...Array.from(s).sort()];
  }, [monsters]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsters.filter((m) => {
      if (typeFilter !== 'All' && m.type !== typeFilter) return false;
      if (crBand === 'low' && m.crNum > 1) return false;
      if (crBand === 'mid' && (m.crNum <= 1 || m.crNum > 5)) return false;
      if (crBand === 'high' && (m.crNum <= 5 || m.crNum > 12)) return false;
      if (crBand === 'epic' && m.crNum <= 12) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.type.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [monsters, search, crBand, typeFilter]);

  if (selected) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Bestiary
          </button>
          <button
            onClick={() => sendMonsterToInitiative(selected)}
            className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Send to Initiative
          </button>
        </div>

        <div className="neon-card rounded-xl p-3 space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-xs text-muted italic">
              {selected.size} {selected.type}
              {selected.subtype ? ` (${selected.subtype})` : ''}, {selected.alignment} • {selected.source}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-bg/75 border border-border rounded-lg p-2 text-center">
            <div>
              <div className="text-[9px] text-muted uppercase">Armor Class</div>
              <div className="font-mono text-sm font-extrabold text-secondary">{selected.ac}</div>
              {selected.acDesc && <div className="text-[9px] text-muted truncate">{selected.acDesc}</div>}
            </div>
            <div>
              <div className="text-[9px] text-muted uppercase">Hit Points</div>
              <div className="font-mono text-sm font-extrabold text-success">{selected.hp}</div>
              <div className="text-[9px] text-muted">{selected.hitDice}</div>
            </div>
            <div>
              <div className="text-[9px] text-muted uppercase">Challenge</div>
              <div className="font-mono text-sm font-extrabold text-primary">CR {selected.cr}</div>
              <div className="text-[9px] text-muted">{selected.xp.toLocaleString()} XP</div>
            </div>
          </div>

          <div className="text-xs"><strong className="text-muted">Speed:</strong> {selected.speed}</div>

          {/* 6 Ability Scores */}
          <div className="grid grid-cols-6 gap-1 text-center">
            {([
              ['STR', selected.str],
              ['DEX', selected.dex],
              ['CON', selected.con],
              ['INT', selected.int],
              ['WIS', selected.wis],
              ['CHA', selected.cha],
            ] as const).map(([lbl, val]) => (
              <div key={lbl} className="bg-bg/80 border border-border rounded-lg py-1.5">
                <div className="text-[9px] text-primary font-bold">{lbl}</div>
                <div className="font-mono text-xs font-extrabold">{val}</div>
                <div className="font-mono text-[10px] text-muted">{mod(val)}</div>
              </div>
            ))}
          </div>

          {/* Secondary Info */}
          <div className="text-[11px] space-y-0.5 bg-bg/60 rounded-lg p-2 border border-border/60">
            {selected.saves && <div><strong className="text-muted">Saving Throws:</strong> {selected.saves}</div>}
            {selected.skills && <div><strong className="text-muted">Skills:</strong> {selected.skills}</div>}
            {selected.vulnerabilities && <div><strong className="text-muted">Vulnerabilities:</strong> {selected.vulnerabilities}</div>}
            {selected.resistances && <div><strong className="text-muted">Resistances:</strong> {selected.resistances}</div>}
            {selected.immunities && <div><strong className="text-muted">Immunities:</strong> {selected.immunities}</div>}
            {selected.conditionImmunities && <div><strong className="text-muted">Condition Immunities:</strong> {selected.conditionImmunities}</div>}
            {selected.senses && <div><strong className="text-muted">Senses:</strong> {selected.senses}</div>}
            <div><strong className="text-muted">Languages:</strong> {selected.languages}</div>
          </div>

          {selected.traits.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-secondary border-b border-border pb-0.5">Traits</div>
              {selected.traits.map((t, i) => (
                <div key={i} className="text-xs leading-relaxed">
                  <strong className="text-text">{t.name}. </strong>
                  <span className="text-text/90">{t.desc}</span>
                </div>
              ))}
            </div>
          )}

          {selected.actions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-primary border-b border-border pb-0.5">Actions</div>
              {selected.actions.map((a, i) => (
                <div key={i} className="text-xs leading-relaxed">
                  <strong className="text-text">{a.name}. </strong>
                  <span className="text-text/90">{a.desc}</span>
                </div>
              ))}
            </div>
          )}

          {selected.reactions && selected.reactions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-accent border-b border-border pb-0.5">Reactions</div>
              {selected.reactions.map((a, i) => (
                <div key={i} className="text-xs leading-relaxed">
                  <strong className="text-text">{a.name}. </strong>
                  <span className="text-text/90">{a.desc}</span>
                </div>
              ))}
            </div>
          )}

          {selected.legendaryActions && selected.legendaryActions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-amber-400 border-b border-border pb-0.5">Legendary Actions</div>
              {selected.legendaryActions.map((a, i) => (
                <div key={i} className="text-xs leading-relaxed">
                  <strong className="text-text">{a.name}. </strong>
                  <span className="text-text/90">{a.desc}</span>
                </div>
              ))}
            </div>
          )}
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
            placeholder={`Search ${monsters.length} 5e14 monsters...`}
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex gap-1.5">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="flex-1 neon-input rounded-lg px-2 py-1 text-[11px]">
            {types.map((t) => <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>)}
          </select>
          <select value={crBand} onChange={(e) => setCrBand(e.target.value as typeof crBand)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            <option value="all">All CR</option>
            <option value="low">CR 0–1</option>
            <option value="mid">CR 2–5</option>
            <option value="high">CR 6–12</option>
            <option value="epic">CR 13+</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.slice(0, 120).map((m) => (
          <div key={m.id} className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2">
            <button onClick={() => setSelected(m)} className="flex-1 text-left min-w-0">
              <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                <Skull className="w-3.5 h-3.5 text-primary shrink-0" />
                {m.name}
              </div>
              <div className="text-[10px] text-muted truncate mt-0.5">
                {m.size} {m.type} • AC {m.ac} • HP {m.hp}
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded bg-bg border border-border font-mono text-[10px] font-bold text-primary">
                CR {m.cr}
              </span>
              <button
                onClick={() => sendMonsterToInitiative(m)}
                className="p-1.5 rounded-lg neon-pill text-success hover:border-success"
                title="Add directly to Initiative"
              >
                <PlusCircle className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
