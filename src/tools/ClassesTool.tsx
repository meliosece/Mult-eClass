import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, ShieldAlert } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { ClassEntry, SubclassEntry } from '../types/dnd';
import { useBackHandler } from '../state/AppContext';

export const ClassesTool: React.FC = () => {
  const [classes, setClasses] = useState<ClassEntry[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassEntry | null>(null);
  const [selectedSub, setSelectedSub] = useState<SubclassEntry | null>(null);
  const [tab, setTab] = useState<'overview' | 'features' | 'subclasses'>('overview');
  const [subSearch, setSubSearch] = useState('');

  useBackHandler(selectedClass !== null, () => {
    if (selectedSub !== null) {
      setSelectedSub(null);
    } else {
      setSelectedClass(null);
      setSubSearch('');
    }
  });

  useEffect(() => {
    dataLoader.classes().then(setClasses);
  }, []);

  const filteredSubs = useMemo(() => {
    if (!selectedClass) return [];
    const q = subSearch.trim().toLowerCase();
    return selectedClass.subclasses.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.source.toLowerCase().includes(q)
    );
  }, [selectedClass, subSearch]);

  if (selectedClass && selectedSub) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <button
          onClick={() => setSelectedSub(null)}
          className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {selectedClass.name} Subclasses
        </button>
        <div className="neon-card rounded-xl p-3 space-y-2">
          <h2 className="text-base font-extrabold text-primary">{selectedSub.name}</h2>
          <div className="text-[11px] text-secondary">{selectedClass.name} • {selectedSub.source}</div>
          <div className="text-xs leading-relaxed whitespace-pre-line text-text/95 pt-1">
            {selectedSub.content}
          </div>
        </div>
      </div>
    );
  }

  if (selectedClass) {
    return (
      <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <button
            onClick={() => {
              setSelectedClass(null);
              setSubSearch('');
            }}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Classes
          </button>
          <span className="font-mono text-xs font-bold text-primary">
            {selectedClass.name} ({selectedClass.hitDie})
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 shrink-0">
          {(['overview', 'features', 'subclasses'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-1.5 rounded-lg text-[11px] font-bold capitalize border ${
                tab === t ? 'neon-pill-active' : 'neon-pill'
              }`}
            >
              {t === 'subclasses' ? `Subclasses (${selectedClass.subclasses.length})` : t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
          {tab === 'overview' && (
            <>
              <div className="neon-card rounded-xl p-3 space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-1.5 bg-bg/70 p-2 rounded-lg border border-border text-[11px]">
                  <div><strong className="text-muted">Hit Die:</strong> {selectedClass.hitDie}</div>
                  <div><strong className="text-muted">Saves:</strong> {selectedClass.savingThrows.join(', ')}</div>
                  <div className="col-span-2"><strong className="text-muted">Primary:</strong> {selectedClass.primaryAbility}</div>
                  <div className="col-span-2"><strong className="text-muted">Multiclass Prereq:</strong> {selectedClass.multiclassPrereq}</div>
                  <div className="col-span-2"><strong className="text-muted">Armor:</strong> {selectedClass.armorProficiencies}</div>
                  <div className="col-span-2"><strong className="text-muted">Weapons:</strong> {selectedClass.weaponProficiencies}</div>
                </div>
                <p className="text-xs leading-relaxed text-text/90 whitespace-pre-line">
                  {selectedClass.description}
                </p>
              </div>

              {selectedClass.tableHeaders && selectedClass.tableRows && selectedClass.tableRows.length > 0 && (
                <div className="neon-card rounded-xl p-2.5 overflow-x-auto">
                  <div className="text-[11px] font-bold uppercase text-primary mb-1.5">
                    Level Progression Table
                  </div>
                  <table className="w-full text-[10px] border-collapse font-mono">
                    <thead>
                      <tr className="border-b border-border text-secondary">
                        {selectedClass.tableHeaders.map((h, i) => (
                          <th key={i} className="text-left px-1.5 py-1 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedClass.tableRows.map((row, ri) => (
                        <tr key={ri} className="border-b border-border/40 hover:bg-surface-2/50">
                          {row.map((cell, ci) => (
                            <td key={ci} className="px-1.5 py-1 align-top">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {tab === 'features' && (
            <div className="space-y-2">
              {selectedClass.features.map((f, i) => (
                <div key={i} className="neon-card rounded-xl p-3 space-y-1">
                  <div className="text-xs font-bold text-primary">{f.name}</div>
                  <div className="text-xs text-text/90 whitespace-pre-line leading-relaxed">{f.text}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'subclasses' && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Filter subclasses..."
                  className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              {filteredSubs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSub(sub)}
                  className="w-full text-left neon-card rounded-xl p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-text">{sub.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-bg border border-border text-secondary shrink-0">
                      {sub.source}
                    </span>
                  </div>
                  {sub.summary && <p className="text-[11px] text-muted line-clamp-2">{sub.summary}</p>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-primary" /> 5e14 Classes &amp; Subclasses
        </h2>
        <span className="text-[10px] font-mono text-muted">{classes.length} classes</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {classes.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setSelectedClass(c);
              setTab('overview');
            }}
            className="neon-card rounded-xl p-3 text-left space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-primary">{c.name}</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-bg border border-border text-secondary">
                {c.hitDie}
              </span>
            </div>
            <div className="text-[10px] text-muted truncate">{c.primaryAbility}</div>
            <div className="text-[10px] font-mono text-text/80 pt-0.5">
              {c.subclasses.length} subclasses
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
