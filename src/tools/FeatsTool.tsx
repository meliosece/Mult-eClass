import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Award, Bookmark, Search } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { FeatEntry } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

export const FeatsTool: React.FC = () => {
  const { bookmarks, toggleBookmark } = useApp();
  const [feats, setFeats] = useState<FeatEntry[]>([]);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'official' | 'none-prereq' | 'saved'>('official');
  const [selected, setSelected] = useState<FeatEntry | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.feats().then(setFeats);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feats.filter((f) => {
      if (filterMode === 'official' && (f.id.endsWith('-ua') || f.source.toLowerCase().includes('unearthed'))) return false;
      if (filterMode === 'none-prereq' && f.prerequisite !== 'None') return false;
      if (filterMode === 'saved' && !bookmarks.includes(`feat:${f.id}`)) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [feats, search, filterMode, bookmarks]);

  if (selected) {
    const bmKey = `feat:${selected.id}`;
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Feats
          </button>
          <button
            onClick={() => toggleBookmark(bmKey)}
            className={`p-1.5 rounded-lg border ${bookmarks.includes(bmKey) ? 'neon-pill-active' : 'neon-pill text-muted'}`}
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>
        <div className="neon-card rounded-xl p-3 space-y-2">
          <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
          <div className="text-[11px] text-secondary">{selected.source}</div>
          <div className="bg-bg/70 border border-border rounded-lg px-2.5 py-1.5 text-xs">
            <strong className="text-muted">Prerequisite:</strong> {selected.prerequisite}
          </div>
          <div className="text-xs leading-relaxed whitespace-pre-line text-text/95">
            {selected.description}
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
            placeholder={`Search ${feats.length} 5e14 feats...`}
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex items-center justify-between gap-1">
          <div className="flex gap-1">
            {(['official', 'all', 'none-prereq', 'saved'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setFilterMode(m)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  filterMode === m ? 'neon-pill-active' : 'neon-pill'
                }`}
              >
                {m === 'official' ? 'Official' : m === 'all' ? 'All (+UA)' : m === 'none-prereq' ? 'No Prereq' : 'Saved'}
              </button>
            ))}
          </div>
          <span className="text-[10px] font-mono text-muted">{filtered.length}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.map((f) => (
          <button
            key={f.id}
            onClick={() => setSelected(f)}
            className="w-full text-left neon-card rounded-xl p-2.5 space-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text flex items-center gap-1.5 truncate">
                <Award className="w-3.5 h-3.5 text-primary shrink-0" />
                {f.name}
              </span>
              {f.prerequisite !== 'None' && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary/20 text-secondary shrink-0 max-w-[120px] truncate">
                  {f.prerequisite}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted line-clamp-2">{f.summary}</p>
          </button>
        ))}
      </div>
    </div>
  );
};
