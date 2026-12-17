import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Filter,
  PlusCircle,
  Search,
  Skull,
  X,
} from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { MonsterEntry } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

type SortField = 'name' | 'cr' | 'hp' | 'ac' | 'size';
type SortDir = 'asc' | 'desc';
type CrBand = 'all' | 'cr0_half' | 'cr1_4' | 'cr5_10' | 'cr11_16' | 'cr17_plus';

const SIZE_ORDER: Record<string, number> = {
  tiny: 1,
  small: 2,
  medium: 3,
  large: 4,
  huge: 5,
  gargantuan: 6,
};

const SORT_OPTIONS: { id: SortField; label: string }[] = [
  { id: 'name', label: 'Name' },
  { id: 'cr', label: 'CR' },
  { id: 'hp', label: 'HP' },
  { id: 'ac', label: 'AC' },
  { id: 'size', label: 'Size' },
];

const ALIGNMENT_FILTERS = ['All', 'Good', 'Evil', 'Neutral', 'Lawful', 'Chaotic', 'Unaligned'];

function mod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

export const BestiaryTool: React.FC = () => {
  const { sendMonsterToInitiative } = useApp();
  const [monsters, setMonsters] = useState<MonsterEntry[]>([]);
  const [search, setSearch] = useState('');
  const [crBand, setCrBand] = useState<CrBand>('all');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [alignmentFilter, setAlignmentFilter] = useState('All');
  const [onlyLegendary, setOnlyLegendary] = useState(false);
  const [onlyFlying, setOnlyFlying] = useState(false);
  const [onlySwim, setOnlySwim] = useState(false);
  const [onlyReactions, setOnlyReactions] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [sortBy, setSortBy] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [displayLimit, setDisplayLimit] = useState(120);
  const [selected, setSelected] = useState<MonsterEntry | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.bestiary().then(setMonsters);
  }, []);

  const types = useMemo(() => {
    const s = new Set(monsters.map((m) => m.type));
    return ['All', ...Array.from(s).sort()];
  }, [monsters]);

  const sizes = useMemo(() => {
    const s = new Set(monsters.map((m) => m.size).filter(Boolean));
    return [
      'All',
      ...Array.from(s).sort(
        (a, b) => (SIZE_ORDER[a.toLowerCase()] ?? 99) - (SIZE_ORDER[b.toLowerCase()] ?? 99)
      ),
    ];
  }, [monsters]);

  const activeFilterCount =
    (typeFilter !== 'All' ? 1 : 0) +
    (crBand !== 'all' ? 1 : 0) +
    (sizeFilter !== 'All' ? 1 : 0) +
    (alignmentFilter !== 'All' ? 1 : 0) +
    (onlyLegendary ? 1 : 0) +
    (onlyFlying ? 1 : 0) +
    (onlySwim ? 1 : 0) +
    (onlyReactions ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('All');
    setCrBand('all');
    setSizeFilter('All');
    setAlignmentFilter('All');
    setOnlyLegendary(false);
    setOnlyFlying(false);
    setOnlySwim(false);
    setOnlyReactions(false);
  };

  const handleSortClick = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = monsters.filter((m) => {
      if (typeFilter !== 'All' && m.type !== typeFilter) return false;
      if (sizeFilter !== 'All' && m.size !== sizeFilter) return false;
      if (
        alignmentFilter !== 'All' &&
        !m.alignment.toLowerCase().includes(alignmentFilter.toLowerCase())
      ) {
        return false;
      }
      if (crBand === 'cr0_half' && m.crNum > 0.5) return false;
      if (crBand === 'cr1_4' && (m.crNum < 1 || m.crNum > 4)) return false;
      if (crBand === 'cr5_10' && (m.crNum < 5 || m.crNum > 10)) return false;
      if (crBand === 'cr11_16' && (m.crNum < 11 || m.crNum > 16)) return false;
      if (crBand === 'cr17_plus' && m.crNum < 17) return false;
      if (onlyLegendary && (!m.legendaryActions || m.legendaryActions.length === 0)) return false;
      if (onlyFlying && !m.speed.toLowerCase().includes('fly')) return false;
      if (onlySwim && !m.speed.toLowerCase().includes('swim')) return false;
      if (onlyReactions && (!m.reactions || m.reactions.length === 0)) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.type.toLowerCase().includes(q) &&
        !(m.subtype ?? '').toLowerCase().includes(q) &&
        !m.alignment.toLowerCase().includes(q) &&
        m.cr.toLowerCase() !== q
      ) {
        return false;
      }
      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortBy === 'cr') {
        cmp = a.crNum - b.crNum;
      } else if (sortBy === 'hp') {
        cmp = a.hp - b.hp;
      } else if (sortBy === 'ac') {
        cmp = a.ac - b.ac;
      } else if (sortBy === 'size') {
        cmp =
          (SIZE_ORDER[a.size.toLowerCase()] ?? 99) - (SIZE_ORDER[b.size.toLowerCase()] ?? 99);
      }
      if (cmp !== 0) return cmp * dir;
      return a.name.localeCompare(b.name);
    });
  }, [
    monsters,
    search,
    crBand,
    typeFilter,
    sizeFilter,
    alignmentFilter,
    onlyLegendary,
    onlyFlying,
    onlySwim,
    onlyReactions,
    sortBy,
    sortDir,
  ]);

  if (selected) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setSelected(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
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
              {selected.subtype ? ` (${selected.subtype})` : ''}, {selected.alignment} •{' '}
              {selected.source}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-bg/75 border border-border rounded-lg p-2 text-center">
            <div>
              <div className="text-[9px] text-muted uppercase">Armor Class</div>
              <div className="font-mono text-sm font-extrabold text-secondary">{selected.ac}</div>
              {selected.acDesc && (
                <div className="text-[9px] text-muted truncate">{selected.acDesc}</div>
              )}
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

          <div className="text-xs">
            <strong className="text-muted">Speed:</strong> {selected.speed}
          </div>

          {/* 6 Ability Scores */}
          <div className="grid grid-cols-6 gap-1 text-center">
            {(
              [
                ['STR', selected.str],
                ['DEX', selected.dex],
                ['CON', selected.con],
                ['INT', selected.int],
                ['WIS', selected.wis],
                ['CHA', selected.cha],
              ] as const
            ).map(([lbl, val]) => (
              <div key={lbl} className="bg-bg/80 border border-border rounded-lg py-1.5">
                <div className="text-[9px] text-primary font-bold">{lbl}</div>
                <div className="font-mono text-xs font-extrabold">{val}</div>
                <div className="font-mono text-[10px] text-muted">{mod(val)}</div>
              </div>
            ))}
          </div>

          {/* Secondary Info */}
          <div className="text-[11px] space-y-0.5 bg-bg/60 rounded-lg p-2 border border-border/60">
            {selected.saves && (
              <div>
                <strong className="text-muted">Saving Throws:</strong> {selected.saves}
              </div>
            )}
            {selected.skills && (
              <div>
                <strong className="text-muted">Skills:</strong> {selected.skills}
              </div>
            )}
            {selected.vulnerabilities && (
              <div>
                <strong className="text-muted">Vulnerabilities:</strong> {selected.vulnerabilities}
              </div>
            )}
            {selected.resistances && (
              <div>
                <strong className="text-muted">Resistances:</strong> {selected.resistances}
              </div>
            )}
            {selected.immunities && (
              <div>
                <strong className="text-muted">Immunities:</strong> {selected.immunities}
              </div>
            )}
            {selected.conditionImmunities && (
              <div>
                <strong className="text-muted">Condition Immunities:</strong>{' '}
                {selected.conditionImmunities}
              </div>
            )}
            {selected.senses && (
              <div>
                <strong className="text-muted">Senses:</strong> {selected.senses}
              </div>
            )}
            <div>
              <strong className="text-muted">Languages:</strong> {selected.languages}
            </div>
          </div>

          {selected.traits.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase text-secondary border-b border-border pb-0.5">
                Traits
              </div>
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
              <div className="text-xs font-bold uppercase text-primary border-b border-border pb-0.5">
                Actions
              </div>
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
              <div className="text-xs font-bold uppercase text-accent border-b border-border pb-0.5">
                Reactions
              </div>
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
              <div className="text-xs font-bold uppercase text-amber-400 border-b border-border pb-0.5">
                Legendary Actions
              </div>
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
      <div className="shrink-0 space-y-1.5">
        {/* Search + Filters Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${monsters.length} 5e14 monsters...`}
              className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-label="Toggle bestiary filters"
            aria-expanded={showFilters}
            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 transition ${
              showFilters || activeFilterCount > 0 ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1 rounded-full bg-bg/30 text-[10px] font-mono">
                {activeFilterCount}
              </span>
            )}
          </button>
          {(activeFilterCount > 0 || search.trim().length > 0) && (
            <button
              type="button"
              onClick={resetFilters}
              aria-label="Reset bestiary filters"
              title="Reset filters"
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort By Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <span className="text-[10px] text-muted font-semibold flex items-center gap-0.5 shrink-0 mr-0.5">
            <ArrowUpDown className="w-3 h-3 text-primary" /> Sort:
          </span>
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSortClick(opt.id)}
                aria-label={`Sort by ${opt.label}`}
                aria-pressed={active}
                className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold flex items-center gap-0.5 shrink-0 transition ${
                  active ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                <span>{opt.label}</span>
                {active &&
                  (sortDir === 'asc' ? (
                    <ArrowUp className="w-3 h-3" />
                  ) : (
                    <ArrowDown className="w-3 h-3" />
                  ))}
              </button>
            );
          })}
          <span className="ml-auto text-[10px] font-mono text-muted shrink-0 pl-1">
            {filteredAndSorted.length}/{monsters.length}
          </span>
        </div>

        {/* Expanded Filters Panel */}
        {showFilters && (
          <div className="space-y-1.5 bg-surface/80 border border-border rounded-xl p-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="neon-input rounded-lg px-2 py-1 text-[11px]"
              >
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All Types' : t}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by CR"
                value={crBand}
                onChange={(e) => setCrBand(e.target.value as CrBand)}
                className="neon-input rounded-lg px-2 py-1 text-[11px]"
              >
                <option value="all">All CR</option>
                <option value="cr0_half">CR 0–1/2</option>
                <option value="cr1_4">CR 1–4</option>
                <option value="cr5_10">CR 5–10</option>
                <option value="cr11_16">CR 11–16</option>
                <option value="cr17_plus">CR 17+</option>
              </select>

              <select
                aria-label="Filter by size"
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="neon-input rounded-lg px-2 py-1 text-[11px]"
              >
                {sizes.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Sizes' : s}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by alignment"
                value={alignmentFilter}
                onChange={(e) => setAlignmentFilter(e.target.value)}
                className="neon-input rounded-lg px-2 py-1 text-[11px]"
              >
                {ALIGNMENT_FILTERS.map((a) => (
                  <option key={a} value={a}>
                    {a === 'All' ? 'All Alignments' : a}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setOnlyLegendary((v) => !v)}
                aria-pressed={onlyLegendary}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${
                  onlyLegendary ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                Legendary
              </button>
              <button
                type="button"
                onClick={() => setOnlyFlying((v) => !v)}
                aria-pressed={onlyFlying}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${
                  onlyFlying ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                Flying
              </button>
              <button
                type="button"
                onClick={() => setOnlySwim((v) => !v)}
                aria-pressed={onlySwim}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${
                  onlySwim ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                Swimmer
              </button>
              <button
                type="button"
                onClick={() => setOnlyReactions((v) => !v)}
                aria-pressed={onlyReactions}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition ${
                  onlyReactions ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                Has Reactions
              </button>
            </div>
          </div>
        )}
      </div>

      <div data-testid="bestiary-list" className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filteredAndSorted.slice(0, displayLimit).map((m) => (
          <div
            key={m.id}
            data-testid={`monster-row-${m.id}`}
            className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
          >
            <button onClick={() => setSelected(m)} className="flex-1 text-left min-w-0">
              <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                <Skull className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{m.name}</span>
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

        {filteredAndSorted.length > displayLimit && (
          <button
            type="button"
            onClick={() => setDisplayLimit((l) => l + 150)}
            className="w-full py-2 rounded-xl neon-pill text-xs font-semibold text-primary hover:border-primary"
          >
            Load More ({filteredAndSorted.length - displayLimit} remaining)
          </button>
        )}

        {filteredAndSorted.length === 0 && (
          <div className="text-center py-8 text-xs text-muted">
            No monsters match the active filters.
          </div>
        )}
      </div>
    </div>
  );
};
