import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Search, Sparkles } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { Spell } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

const CLASSES = ['All', 'Artificer', 'Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
const SCHOOLS = ['All', 'Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];

export const SpellsTool: React.FC = () => {
  const { bookmarks, toggleBookmark } = useApp();
  const [spells, setSpells] = useState<Spell[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<string>('all');
  const [cls, setCls] = useState('All');
  const [school, setSchool] = useState('All');
  const [onlyConc, setOnlyConc] = useState(false);
  const [onlyRitual, setOnlyRitual] = useState(false);
  const [onlyFav, setOnlyFav] = useState(false);
  const [selected, setSelected] = useState<Spell | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.spells().then((list) => {
      setSpells(list);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spells.filter((s) => {
      if (level !== 'all' && s.level !== Number(level)) return false;
      if (cls !== 'All' && !s.classes.includes(cls)) return false;
      if (school !== 'All' && s.school.toLowerCase() !== school.toLowerCase()) return false;
      if (onlyConc && !s.concentration) return false;
      if (onlyRitual && !s.ritual) return false;
      if (onlyFav && !bookmarks.includes(`spell:${s.id}`)) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [spells, search, level, cls, school, onlyConc, onlyRitual, onlyFav, bookmarks]);

  if (selected) {
    const bmKey = `spell:${selected.id}`;
    const isBm = bookmarks.includes(bmKey);
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> All Spells
          </button>
          <button
            onClick={() => toggleBookmark(bmKey)}
            className={`p-1.5 rounded-lg border ${isBm ? 'neon-pill-active' : 'neon-pill text-muted'}`}
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>

        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-xs text-secondary italic">
              {selected.level === 0 ? `${selected.school} cantrip` : `Level ${selected.level} ${selected.school}`}
              {selected.ritual ? ' (ritual)' : ''} • {selected.source}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-bg/70 p-2.5 rounded-lg border border-border">
            <div><strong className="text-muted">Casting Time:</strong> {selected.castingTime}</div>
            <div><strong className="text-muted">Range:</strong> {selected.range}</div>
            <div><strong className="text-muted">Components:</strong> {selected.components}</div>
            <div><strong className="text-muted">Duration:</strong> {selected.duration}</div>
          </div>

          <div className="text-xs leading-relaxed text-text/95 whitespace-pre-line">
            {selected.description}
          </div>

          {selected.atHigherLevels && (
            <div className="p-2.5 rounded-lg bg-secondary/10 border border-secondary/40 text-xs">
              <strong className="text-secondary">At Higher Levels: </strong>
              {selected.atHigherLevels}
            </div>
          )}

          {selected.classes.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {selected.classes.map((c) => (
                <span key={c} className="px-2 py-0.5 rounded bg-surface-2 border border-border text-[10px] font-semibold">
                  {c}
                </span>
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
            placeholder={`Search ${spells.length} 5e14 spells...`}
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            <option value="all">All Levels</option>
            <option value="0">Cantrip (0)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
              <option key={l} value={l}>Level {l}</option>
            ))}
          </select>
          <select value={cls} onChange={(e) => setCls(e.target.value)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            {CLASSES.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Classes' : c}</option>)}
          </select>
          <select value={school} onChange={(e) => setSchool(e.target.value)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            {SCHOOLS.map((sc) => <option key={sc} value={sc}>{sc === 'All' ? 'All Schools' : sc}</option>)}
          </select>
        </div>

        <div className="flex items-center justify-between gap-1 flex-wrap">
          <div className="flex gap-1">
            <button onClick={() => setOnlyConc((v) => !v)} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${onlyConc ? 'neon-pill-active' : 'neon-pill'}`}>Conc</button>
            <button onClick={() => setOnlyRitual((v) => !v)} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${onlyRitual ? 'neon-pill-active' : 'neon-pill'}`}>Ritual</button>
            <button onClick={() => setOnlyFav((v) => !v)} className={`px-2 py-0.5 rounded text-[10px] font-bold border ${onlyFav ? 'neon-pill-active' : 'neon-pill'}`}>Saved</button>
          </div>
          <span className="text-[10px] font-mono text-muted">{filtered.length} spells</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {loading ? (
          <div className="text-center py-8 text-xs text-muted">Loading 5e14 spells...</div>
        ) : (
          filtered.slice(0, 120).map((s) => (
            <button
              key={s.id}
              onClick={() => setSelected(s)}
              className="w-full text-left neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-primary shrink-0" />
                  {s.name}
                </div>
                <div className="text-[10px] text-muted truncate mt-0.5">
                  {s.castingTime} • {s.range} • {s.classes.slice(0, 3).join(', ')}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {s.concentration && <span className="px-1 py-0.5 rounded bg-secondary/20 text-secondary text-[9px] font-bold">C</span>}
                {s.ritual && <span className="px-1 py-0.5 rounded bg-success/20 text-success text-[9px] font-bold">R</span>}
                <span className="px-2 py-0.5 rounded-md bg-bg border border-border font-mono text-[10px] font-bold text-primary">
                  {s.level === 0 ? 'CAN' : `L${s.level}`}
                </span>
              </div>
            </button>
          ))
        )}
        {!loading && filtered.length > 120 && (
          <div className="text-center py-2 text-[10px] text-muted">
            Showing first 120 of {filtered.length} matches — narrow your search/filters.
          </div>
        )}
      </div>
    </div>
  );
};
