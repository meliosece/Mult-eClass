import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Filter,
  Minus,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { Spell } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

export type TriState = 'any' | 'pos' | 'neg';
type TriMap = Record<string, TriState>;

const CLASSES = [
  'All',
  'Artificer',
  'Bard',
  'Cleric',
  'Druid',
  'Paladin',
  'Ranger',
  'Sorcerer',
  'Warlock',
  'Wizard',
];
const SCHOOLS = [
  'All',
  'Abjuration',
  'Conjuration',
  'Divination',
  'Enchantment',
  'Evocation',
  'Illusion',
  'Necromancy',
  'Transmutation',
];

const COMPONENT_FILTERS = [
  { id: 'v', label: 'Verbal (V)' },
  { id: 's', label: 'Somatic (S)' },
  { id: 'm', label: 'Material (M)' },
  { id: 'conc', label: 'Concentration' },
  { id: 'ritual', label: 'Ritual' },
];

const CASTING_TIME_FILTERS = [
  { id: 'action', label: '1 Action' },
  { id: 'bonus', label: 'Bonus Action' },
  { id: 'reaction', label: 'Reaction' },
  { id: 'minute_plus', label: '1 Min+' },
];

const RANGE_FILTERS = [
  { id: 'self', label: 'Self' },
  { id: 'touch', label: 'Touch' },
  { id: 'short', label: '5–30 ft' },
  { id: 'medium', label: '35–90 ft' },
  { id: 'long', label: '100+ ft / Sight' },
];

const DURATION_FILTERS = [
  { id: 'instant', label: 'Instant' },
  { id: 'round', label: '1 Round' },
  { id: 'min_1', label: '1 Min' },
  { id: 'min_10', label: '10 Min' },
  { id: 'hour_1', label: '1 Hour' },
  { id: 'long', label: '8h+ / Special' },
];

const DAMAGE_TYPES = [
  'acid',
  'bludgeoning',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'piercing',
  'poison',
  'psychic',
  'radiant',
  'slashing',
  'thunder',
];

const SAVING_THROWS = [
  { id: 'strength', label: 'STR' },
  { id: 'dexterity', label: 'DEX' },
  { id: 'constitution', label: 'CON' },
  { id: 'intelligence', label: 'INT' },
  { id: 'wisdom', label: 'WIS' },
  { id: 'charisma', label: 'CHA' },
];

function cycleTriState(cur: TriState | undefined): TriState {
  if (!cur || cur === 'any') return 'pos';
  if (cur === 'pos') return 'neg';
  return 'any';
}

export function extractSpellTraits(spell: Spell) {
  // Strip material description in parentheses before checking V / S / M tokens
  const compHead = spell.components.replace(/\([^)]*\)/g, '').toUpperCase();
  const hasV = /\bV\b/.test(compHead);
  const hasS = /\bS\b/.test(compHead);
  const hasM = /\bM\b/.test(compHead);

  const ct = spell.castingTime.toLowerCase();
  const castingBucket = ct.includes('bonus')
    ? 'bonus'
    : ct.includes('reaction')
    ? 'reaction'
    : ct.includes('minute') || ct.includes('hour')
    ? 'minute_plus'
    : 'action';

  const rng = spell.range.toLowerCase();
  let rangeBucket = 'long';
  if (rng.startsWith('self')) {
    rangeBucket = 'self';
  } else if (rng.startsWith('touch')) {
    rangeBucket = 'touch';
  } else {
    const feetMatch = rng.match(/(\d+)\s*(?:feet|foot|ft)/);
    if (feetMatch) {
      const ft = Number(feetMatch[1]);
      if (ft <= 30) rangeBucket = 'short';
      else if (ft <= 90) rangeBucket = 'medium';
      else rangeBucket = 'long';
    }
  }

  const dur = spell.duration.toLowerCase();
  let durationBucket = 'long';
  if (dur.includes('instant')) durationBucket = 'instant';
  else if (dur.includes('round')) durationBucket = 'round';
  else if (/\b10\s+minutes?\b/.test(dur)) durationBucket = 'min_10';
  else if (/\b1\s+minute\b/.test(dur)) durationBucket = 'min_1';
  else if (/\b1\s+hour\b/.test(dur)) durationBucket = 'hour_1';
  else durationBucket = 'long';

  // Detect actual dealt damage types (avoiding false positives like "resistance against fire damage")
  const text = `${spell.description} ${spell.atHigherLevels ?? ''}`.toLowerCase();
  const cleanedForDamage = text.replace(
    /(?:resistance|immunity|immune|resistant)\s+(?:to|against)\s+[^.;]+/g,
    ''
  );
  const damageSet = new Set<string>();
  for (const dt of DAMAGE_TYPES) {
    const re = new RegExp(`\\b${dt}\\s+damage\\b`, 'i');
    if (re.test(cleanedForDamage)) {
      damageSet.add(dt);
    }
  }

  const saveSet = new Set<string>();
  for (const sv of SAVING_THROWS) {
    const re = new RegExp(`\\b${sv.id}\\s+saving\\s+throw\\b`, 'i');
    if (re.test(text)) {
      saveSet.add(sv.id);
    }
  }

  return {
    components: {
      v: hasV,
      s: hasS,
      m: hasM,
      conc: spell.concentration,
      ritual: spell.ritual,
    } as Record<string, boolean>,
    castingBucket,
    rangeBucket,
    durationBucket,
    damageSet,
    saveSet,
  };
}

function matchesBucketTriMap(bucketValue: string, map: TriMap): boolean {
  const positives = Object.entries(map)
    .filter(([, st]) => st === 'pos')
    .map(([k]) => k);
  const negatives = Object.entries(map)
    .filter(([, st]) => st === 'neg')
    .map(([k]) => k);

  if (positives.length > 0 && !positives.includes(bucketValue)) return false;
  if (negatives.includes(bucketValue)) return false;
  return true;
}

function matchesSetTriMap(set: Set<string>, map: TriMap): boolean {
  const positives = Object.entries(map)
    .filter(([, st]) => st === 'pos')
    .map(([k]) => k);
  const negatives = Object.entries(map)
    .filter(([, st]) => st === 'neg')
    .map(([k]) => k);

  if (positives.length > 0 && !positives.some((k) => set.has(k))) return false;
  if (negatives.some((k) => set.has(k))) return false;
  return true;
}

function countActiveTri(map: TriMap): number {
  return Object.values(map).filter((v) => v === 'pos' || v === 'neg').length;
}

export const SpellsTool: React.FC = () => {
  const { bookmarks, toggleBookmark } = useApp();
  const [spells, setSpells] = useState<Spell[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<string>('all');
  const [cls, setCls] = useState('All');
  const [school, setSchool] = useState('All');
  const [onlyFav, setOnlyFav] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Tri-state (+ / - / any) Advanced Search filter maps
  const [compFilters, setCompFilters] = useState<TriMap>({});
  const [castFilters, setCastFilters] = useState<TriMap>({});
  const [rangeFilters, setRangeFilters] = useState<TriMap>({});
  const [durFilters, setDurFilters] = useState<TriMap>({});
  const [dmgFilters, setDmgFilters] = useState<TriMap>({});
  const [saveFilters, setSaveFilters] = useState<TriMap>({});

  const [displayLimit, setDisplayLimit] = useState(120);
  const [selected, setSelected] = useState<Spell | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));

  useEffect(() => {
    dataLoader.spells().then((list) => {
      setSpells(list);
      setLoading(false);
    });
  }, []);

  const spellsWithTraits = useMemo(
    () => spells.map((spell) => ({ spell, traits: extractSpellTraits(spell) })),
    [spells]
  );

  const trimmedSearch = search.trim();
  const isTitleOnlySearch = trimmedSearch.startsWith('.');
  const cleanQuery = (isTitleOnlySearch ? trimmedSearch.slice(1) : trimmedSearch)
    .trim()
    .toLowerCase();

  const advancedCount =
    countActiveTri(compFilters) +
    countActiveTri(castFilters) +
    countActiveTri(rangeFilters) +
    countActiveTri(durFilters) +
    countActiveTri(dmgFilters) +
    countActiveTri(saveFilters);

  const clearAdvanced = () => {
    setCompFilters({});
    setCastFilters({});
    setRangeFilters({});
    setDurFilters({});
    setDmgFilters({});
    setSaveFilters({});
  };

  const toggleTitlePrefix = () => {
    if (search.trimStart().startsWith('.')) {
      setSearch(search.replace(/^\s*\./, ''));
    } else {
      setSearch(`.${search}`);
    }
  };

  const filtered = useMemo(() => {
    return spellsWithTraits
      .filter(({ spell: s, traits }) => {
        if (level !== 'all' && s.level !== Number(level)) return false;
        if (cls !== 'All' && !s.classes.includes(cls)) return false;
        if (school !== 'All' && s.school.toLowerCase() !== school.toLowerCase()) return false;
        if (onlyFav && !bookmarks.includes(`spell:${s.id}`)) return false;

        // Components & flags: AND across all + and - states
        for (const [k, st] of Object.entries(compFilters)) {
          if (st === 'pos' && !traits.components[k]) return false;
          if (st === 'neg' && traits.components[k]) return false;
        }

        if (!matchesBucketTriMap(traits.castingBucket, castFilters)) return false;
        if (!matchesBucketTriMap(traits.rangeBucket, rangeFilters)) return false;
        if (!matchesBucketTriMap(traits.durationBucket, durFilters)) return false;
        if (!matchesSetTriMap(traits.damageSet, dmgFilters)) return false;
        if (!matchesSetTriMap(traits.saveSet, saveFilters)) return false;

        if (cleanQuery) {
          const inTitle = s.name.toLowerCase().includes(cleanQuery);
          if (isTitleOnlySearch) {
            if (!inTitle) return false;
          } else {
            const inDesc =
              s.description.toLowerCase().includes(cleanQuery) ||
              (s.atHigherLevels ?? '').toLowerCase().includes(cleanQuery);
            if (!inTitle && !inDesc) return false;
          }
        }
        return true;
      })
      .map((item) => item.spell);
  }, [
    spellsWithTraits,
    level,
    cls,
    school,
    onlyFav,
    bookmarks,
    compFilters,
    castFilters,
    rangeFilters,
    durFilters,
    dmgFilters,
    saveFilters,
    cleanQuery,
    isTitleOnlySearch,
  ]);

  const renderTriChip = (
    groupLabel: string,
    id: string,
    label: string,
    map: TriMap,
    setMap: React.Dispatch<React.SetStateAction<TriMap>>
  ) => {
    const state: TriState = map[id] ?? 'any';
    return (
      <button
        key={id}
        type="button"
        onClick={() => setMap((prev) => ({ ...prev, [id]: cycleTriState(prev[id]) }))}
        aria-label={`${groupLabel} ${label}: ${
          state === 'pos' ? 'include' : state === 'neg' ? 'exclude' : 'any'
        }`}
        data-tristate={state}
        className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold flex items-center gap-0.5 transition ${
          state === 'pos'
            ? 'bg-success/20 border-success text-success shadow-neon-sm'
            : state === 'neg'
            ? 'bg-danger/20 border-danger text-danger line-through'
            : 'neon-pill text-muted hover:text-text'
        }`}
        title="Tap once for + Include, twice for − Exclude, third to reset"
      >
        {state === 'pos' && <Plus className="w-2.5 h-2.5 shrink-0" />}
        {state === 'neg' && <Minus className="w-2.5 h-2.5 shrink-0" />}
        <span className="capitalize">{label}</span>
      </button>
    );
  };

  if (selected) {
    const bmKey = `spell:${selected.id}`;
    const isBm = bookmarks.includes(bmKey);
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSelected(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All Spells
          </button>
          <button
            onClick={() => toggleBookmark(bmKey)}
            className={`p-1.5 rounded-lg border ${
              isBm ? 'neon-pill-active' : 'neon-pill text-muted'
            }`}
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>

        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-xs text-secondary italic">
              {selected.level === 0
                ? `${selected.school} cantrip`
                : `Level ${selected.level} ${selected.school}`}
              {selected.ritual ? ' (ritual)' : ''} • {selected.source}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-bg/70 p-2.5 rounded-lg border border-border">
            <div>
              <strong className="text-muted">Casting Time:</strong> {selected.castingTime}
            </div>
            <div>
              <strong className="text-muted">Range:</strong> {selected.range}
            </div>
            <div>
              <strong className="text-muted">Components:</strong> {selected.components}
            </div>
            <div>
              <strong className="text-muted">Duration:</strong> {selected.duration}
            </div>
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
                <span
                  key={c}
                  className="px-2 py-0.5 rounded bg-surface-2 border border-border text-[10px] font-semibold"
                >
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
      <div className="shrink-0 space-y-1.5">
        {/* Search Input with '.' Title-Only Flag & Advanced Search Toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${spells.length} spells (prefix . for title only)`}
              aria-label="Search spells"
              className="w-full neon-input rounded-lg pl-8 pr-16 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={toggleTitlePrefix}
              aria-label="Toggle title-only dot prefix"
              aria-pressed={isTitleOnlySearch}
              title="Prefix with . to match spell titles only"
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border transition ${
                isTitleOnlySearch
                  ? 'neon-pill-active'
                  : 'bg-surface-2 border-border text-muted hover:text-text'
              }`}
            >
              .Title
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-label="Toggle advanced spell search"
            aria-expanded={showAdvanced}
            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shrink-0 transition ${
              showAdvanced || advancedCount > 0 ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Adv</span>
            {advancedCount > 0 && (
              <span className="px-1 rounded-full bg-bg/30 text-[10px] font-mono">
                {advancedCount}
              </span>
            )}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <select
            aria-label="Filter by spell level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            <option value="all">All Levels</option>
            <option value="0">Cantrip (0)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
              <option key={l} value={l}>
                Level {l}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by class"
            value={cls}
            onChange={(e) => setCls(e.target.value)}
            className="neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Classes' : c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by school"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
            className="neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            {SCHOOLS.map((sc) => (
              <option key={sc} value={sc}>
                {sc === 'All' ? 'All Schools' : sc}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-1 flex-wrap">
          <div className="flex gap-1 items-center flex-wrap">
            {renderTriChip('Component', 'conc', 'Conc', compFilters, setCompFilters)}
            {renderTriChip('Component', 'ritual', 'Ritual', compFilters, setCompFilters)}
            <button
              type="button"
              onClick={() => setOnlyFav((v) => !v)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                onlyFav ? 'neon-pill-active' : 'neon-pill text-muted'
              }`}
            >
              Saved
            </button>
            {isTitleOnlySearch && (
              <span
                data-testid="title-only-badge"
                className="px-1.5 py-0.5 rounded bg-primary/15 border border-primary/40 text-[10px] font-mono text-primary"
              >
                Title-only
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono text-muted">{filtered.length} spells</span>
        </div>

        {/* Positive (+) / Negative (-) Advanced Search Panel */}
        {showAdvanced && (
          <div
            data-testid="spells-advanced-panel"
            className="max-h-56 overflow-y-auto neon-card rounded-xl p-2.5 space-y-2 bg-surface/95"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] text-muted">
                Tap chip: <span className="text-success font-bold">+ Include</span> →{' '}
                <span className="text-danger font-bold">− Exclude</span> → Any
              </div>
              {advancedCount > 0 && (
                <button
                  type="button"
                  onClick={clearAdvanced}
                  aria-label="Reset advanced spell filters"
                  className="px-1.5 py-0.5 rounded neon-pill text-[10px] text-danger flex items-center gap-0.5 shrink-0"
                >
                  <X className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Components</div>
              <div className="flex flex-wrap gap-1">
                {COMPONENT_FILTERS.map((f) =>
                  renderTriChip('Component', f.id, f.label, compFilters, setCompFilters)
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Casting Time</div>
              <div className="flex flex-wrap gap-1">
                {CASTING_TIME_FILTERS.map((f) =>
                  renderTriChip('Casting Time', f.id, f.label, castFilters, setCastFilters)
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Range</div>
              <div className="flex flex-wrap gap-1">
                {RANGE_FILTERS.map((f) =>
                  renderTriChip('Range', f.id, f.label, rangeFilters, setRangeFilters)
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Duration</div>
              <div className="flex flex-wrap gap-1">
                {DURATION_FILTERS.map((f) =>
                  renderTriChip('Duration', f.id, f.label, durFilters, setDurFilters)
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Damage Type</div>
              <div className="flex flex-wrap gap-1">
                {DAMAGE_TYPES.map((dt) =>
                  renderTriChip('Damage', dt, dt, dmgFilters, setDmgFilters)
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-primary">Saving Throw</div>
              <div className="flex flex-wrap gap-1">
                {SAVING_THROWS.map((sv) =>
                  renderTriChip('Save', sv.id, sv.label, saveFilters, setSaveFilters)
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div data-testid="spells-list" className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {loading ? (
          <div className="text-center py-8 text-xs text-muted">Loading 5e14 spells...</div>
        ) : (
          filtered.slice(0, displayLimit).map((s) => (
            <button
              key={s.id}
              data-testid={`spell-row-${s.id}`}
              onClick={() => setSelected(s)}
              className="w-full text-left neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-primary shrink-0" />
                  {s.name}
                </div>
                <div className="text-[10px] text-muted truncate mt-0.5">
                  {s.castingTime} • {s.range} • {s.components.replace(/\([^)]*\)/g, '').trim()} •{' '}
                  {s.classes.slice(0, 3).join(', ')}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {s.concentration && (
                  <span className="px-1 py-0.5 rounded bg-secondary/20 text-secondary text-[9px] font-bold">
                    C
                  </span>
                )}
                {s.ritual && (
                  <span className="px-1 py-0.5 rounded bg-success/20 text-success text-[9px] font-bold">
                    R
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-bg border border-border font-mono text-[10px] font-bold text-primary">
                  {s.level === 0 ? 'CAN' : `L${s.level}`}
                </span>
              </div>
            </button>
          ))
        )}
        {!loading && filtered.length > displayLimit && (
          <button
            type="button"
            onClick={() => setDisplayLimit((l) => l + 150)}
            className="w-full py-2 rounded-xl neon-pill text-xs font-semibold text-primary hover:border-primary"
          >
            Load More ({filtered.length - displayLimit} remaining)
          </button>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-8 text-xs text-muted">
            No spells match the current search and filters.
          </div>
        )}
      </div>
    </div>
  );
};
