import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { CONDITIONS_5E14 } from '../state/toolRegistry';
import { dataLoader } from '../services/dataLoader';
import { ExtraEntry } from '../types/dnd';
import { useBackHandler } from '../state/AppContext';

const COMBAT_ACTIONS = [
  { name: 'Attack', desc: 'Make 1 melee or ranged weapon attack (or more with Extra Attack). Includes Grapple & Shove.' },
  { name: 'Cast a Spell', desc: 'Cast a spell with a casting time of 1 action.' },
  { name: 'Dash', desc: 'Gain extra movement equal to your current speed for this turn.' },
  { name: 'Disengage', desc: 'Your movement does not provoke opportunity attacks for the rest of the turn.' },
  { name: 'Dodge', desc: 'Attacks against you have disadvantage (if you can see attacker) & DEX saves have advantage.' },
  { name: 'Help', desc: 'Give an ally advantage on their next ability check or attack roll against a target within 5 ft.' },
  { name: 'Hide', desc: 'Make a Dexterity (Stealth) check to attempt to become hidden.' },
  { name: 'Ready', desc: 'Prepare an action + trigger using your Reaction before the start of your next turn.' },
  { name: 'Search / Use Object', desc: 'Devote attention to finding something, or interact with a second/complex object.' },
];

const COVER_AND_REST = [
  { label: 'Half Cover', value: '+2 bonus to AC and DEX saving throws.' },
  { label: 'Three-Quarters Cover', value: '+5 bonus to AC and DEX saving throws.' },
  { label: 'Total Cover', value: "Can't be targeted directly by an attack or a spell." },
  { label: 'Short Rest (1 hour)', value: 'Spend Hit Dice + CON mod to recover HP; recharge short-rest abilities & Warlock slots.' },
  { label: 'Long Rest (8 hours)', value: 'Regain all lost HP, half max Hit Dice (min 1), all spell slots, reduce Exhaustion by 1.' },
  { label: 'Concentration Check', value: 'CON Save DC = max(10, floor(damage / 2)) whenever you take damage.' },
];

export const RulesTool: React.FC = () => {
  const [tab, setTab] = useState<'quick' | 'extras'>('quick');
  const [extras, setExtras] = useState<ExtraEntry[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [selectedExtra, setSelectedExtra] = useState<ExtraEntry | null>(null);

  useBackHandler(selectedExtra !== null, () => setSelectedExtra(null));
  const [strScore, setStrScore] = useState(14);

  useEffect(() => {
    dataLoader.extras().then(setExtras);
  }, []);

  const categories = useMemo(() => {
    const s = new Set(extras.map((e) => e.category));
    return ['All', ...Array.from(s).sort()];
  }, [extras]);

  const filteredExtras = useMemo(() => {
    const q = search.trim().toLowerCase();
    return extras.filter((e) => {
      if (cat !== 'All' && e.category !== cat) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [extras, search, cat]);

  if (selectedExtra) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <button onClick={() => setSelectedExtra(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Wikidot Extras
        </button>
        <div className="neon-card rounded-xl p-3 space-y-2">
          <h2 className="text-base font-extrabold text-primary">{selectedExtra.name}</h2>
          <div className="text-[11px] text-secondary">{selectedExtra.category}</div>
          <div className="text-xs leading-relaxed whitespace-pre-line text-text/95">
            {selectedExtra.content}
          </div>
        </div>
      </div>
    );
  }

  const strMod = Math.floor((strScore - 10) / 2);

  return (
    <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden">
      <div className="grid grid-cols-2 gap-1.5 shrink-0">
        <button
          onClick={() => setTab('quick')}
          className={`py-1.5 rounded-lg text-xs font-bold border ${tab === 'quick' ? 'neon-pill-active' : 'neon-pill'}`}
        >
          5e14 Quick Reference
        </button>
        <button
          onClick={() => setTab('extras')}
          className={`py-1.5 rounded-lg text-xs font-bold border ${tab === 'extras' ? 'neon-pill-active' : 'neon-pill'}`}
        >
          Wikidot Extras ({extras.length})
        </button>
      </div>

      {tab === 'quick' ? (
        <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
          {/* Jump & Carry Weight Calculator */}
          <section className="neon-card rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-primary">Carry &amp; Jump Calculator (5e14)</span>
              <div className="flex items-center gap-1.5">
                <span className="text-muted text-[11px]">STR:</span>
                <button onClick={() => setStrScore((s) => Math.max(1, s - 1))} className="w-6 h-6 rounded neon-pill font-bold">-</button>
                <span className="font-mono font-bold w-6 text-center">{strScore}</span>
                <button onClick={() => setStrScore((s) => Math.min(30, s + 1))} className="w-6 h-6 rounded neon-pill font-bold">+</button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center text-[11px]">
              <div className="bg-bg/75 border border-border rounded-lg p-1.5">
                <div className="text-[9px] text-muted">CARRY</div>
                <div className="font-mono font-bold text-text">{strScore * 15} lb</div>
              </div>
              <div className="bg-bg/75 border border-border rounded-lg p-1.5">
                <div className="text-[9px] text-muted">PUSH / LIFT</div>
                <div className="font-mono font-bold text-text">{strScore * 30} lb</div>
              </div>
              <div className="bg-bg/75 border border-border rounded-lg p-1.5">
                <div className="text-[9px] text-muted">LONG JUMP</div>
                <div className="font-mono font-bold text-secondary">{strScore} ft</div>
              </div>
              <div className="bg-bg/75 border border-border rounded-lg p-1.5">
                <div className="text-[9px] text-muted">HIGH JUMP</div>
                <div className="font-mono font-bold text-primary">{Math.max(0, 3 + strMod)} ft</div>
              </div>
            </div>
          </section>

          {/* Cover & Rest */}
          <section className="neon-card rounded-xl p-3 space-y-1.5">
            <div className="text-xs font-bold uppercase text-secondary">Cover, Rest &amp; Concentration</div>
            {COVER_AND_REST.map((item) => (
              <div key={item.label} className="text-xs bg-bg/60 border border-border/60 rounded-lg px-2.5 py-1.5">
                <strong className="text-primary">{item.label}:</strong>{' '}
                <span className="text-text/90">{item.value}</span>
              </div>
            ))}
          </section>

          {/* Actions in Combat */}
          <section className="neon-card rounded-xl p-3 space-y-1.5">
            <div className="text-xs font-bold uppercase text-primary">Actions in Combat</div>
            {COMBAT_ACTIONS.map((a) => (
              <div key={a.name} className="text-xs bg-bg/60 border border-border/60 rounded-lg px-2.5 py-1.5">
                <strong className="text-text">{a.name}:</strong>{' '}
                <span className="text-muted">{a.desc}</span>
              </div>
            ))}
          </section>

          {/* Conditions */}
          <section className="neon-card rounded-xl p-3 space-y-1.5">
            <div className="text-xs font-bold uppercase text-secondary">All 5e14 Conditions</div>
            {CONDITIONS_5E14.map((c) => (
              <div key={c.name} className="text-xs bg-bg/60 border border-border/60 rounded-lg px-2.5 py-1.5">
                <strong className="text-primary">{c.name}:</strong>{' '}
                <span className="text-text/90">{c.summary}</span>
              </div>
            ))}
          </section>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-2 overflow-hidden">
          <div className="shrink-0 space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Invocations, Infusions, Maneuvers, Poisons, Boons..."
                className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {categories.map((c) => (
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
            {filteredExtras.map((ex) => (
              <button
                key={ex.id}
                onClick={() => setSelectedExtra(ex)}
                className="w-full text-left neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                    {ex.name}
                  </div>
                  <div className="text-[10px] text-secondary">{ex.category}</div>
                </div>
                <span className="text-[10px] text-muted font-mono shrink-0">Read →</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
