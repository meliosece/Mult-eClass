import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookUser, Search } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { BackgroundEntry } from '../types/dnd';
import { useBackHandler } from '../state/AppContext';

export const BackgroundsTool: React.FC = () => {
  const [items, setItems] = useState<BackgroundEntry[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<BackgroundEntry | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.backgrounds().then(setItems);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.skillProficiencies.toLowerCase().includes(q) ||
        b.featureName.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
    );
  }, [items, search]);

  if (selected) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Backgrounds
        </button>
        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-[11px] text-secondary">{selected.source}</div>
          </div>
          <div className="bg-bg/70 border border-border rounded-lg p-2.5 space-y-1 text-[11px]">
            <div><strong className="text-muted">Skills:</strong> {selected.skillProficiencies}</div>
            <div><strong className="text-muted">Tools:</strong> {selected.toolProficiencies}</div>
            <div><strong className="text-muted">Languages:</strong> {selected.languages}</div>
            <div><strong className="text-muted">Equipment:</strong> {selected.equipment}</div>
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
      <div className="relative shrink-0">
        <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${items.length} 5e14 backgrounds (or by skill)...`}
          className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
        />
      </div>
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.map((b) => (
          <button
            key={b.id}
            onClick={() => setSelected(b)}
            className="w-full text-left neon-card rounded-xl p-2.5 space-y-0.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-text flex items-center gap-1.5 truncate">
                <BookUser className="w-3.5 h-3.5 text-primary shrink-0" />
                {b.name}
              </span>
              <span className="text-[10px] text-muted shrink-0 max-w-[110px] truncate">{b.source}</span>
            </div>
            <div className="text-[10px] text-secondary truncate">Skills: {b.skillProficiencies}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
