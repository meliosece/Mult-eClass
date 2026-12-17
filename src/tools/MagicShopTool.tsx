import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Gem, RefreshCw, Search } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { MagicItem } from '../types/dnd';
import { useApp, useBackHandler } from '../state/AppContext';

const RARITIES = ['All', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact', 'Varies'];

const RARITY_COLOR: Record<string, string> = {
  Common: 'text-muted',
  Uncommon: 'text-success',
  Rare: 'text-sky-400',
  'Very Rare': 'text-secondary',
  Legendary: 'text-amber-400',
  Artifact: 'text-primary',
};

export const MagicShopTool: React.FC = () => {
  const { bookmarks, toggleBookmark } = useApp();
  const [items, setItems] = useState<MagicItem[]>([]);
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState('All');
  const [attuneOnly, setAttuneOnly] = useState<'all' | 'yes' | 'no'>('all');
  const [selected, setSelected] = useState<MagicItem | null>(null);

  useBackHandler(selected !== null, () => setSelected(null));
  const [stockMode, setStockMode] = useState<string | null>(null);
  const [generatedStock, setGeneratedStock] = useState<MagicItem[]>([]);

  useEffect(() => {
    dataLoader.magicItems().then(setItems);
  }, []);

  const generateShopStock = (tier: 'village' | 'town' | 'city' | 'arcane') => {
    const weights: Record<string, Record<string, number>> = {
      village: { Common: 5, Uncommon: 2 },
      town: { Common: 4, Uncommon: 5, Rare: 1 },
      city: { Common: 3, Uncommon: 5, Rare: 4, 'Very Rare': 1 },
      arcane: { Uncommon: 4, Rare: 5, 'Very Rare': 3, Legendary: 1 },
    };
    const spec = weights[tier];
    const picked: MagicItem[] = [];
    for (const [rar, count] of Object.entries(spec)) {
      const pool = items.filter((i) => i.rarity.toLowerCase() === rar.toLowerCase());
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      picked.push(...shuffled.slice(0, count));
    }
    setGeneratedStock(picked);
    setStockMode(tier);
  };

  const filtered = useMemo(() => {
    const sourceList = stockMode ? generatedStock : items;
    const q = search.trim().toLowerCase();
    return sourceList.filter((it) => {
      if (rarity !== 'All' && it.rarity.toLowerCase() !== rarity.toLowerCase()) return false;
      const needsAtt = it.attunement.toLowerCase() !== 'no';
      if (attuneOnly === 'yes' && !needsAtt) return false;
      if (attuneOnly === 'no' && needsAtt) return false;
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !it.itemType.toLowerCase().includes(q) &&
        !it.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, generatedStock, stockMode, search, rarity, attuneOnly]);

  if (selected) {
    const bmKey = `magic:${selected.id}`;
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelected(null)} className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Magic Shop
          </button>
          <button
            onClick={() => toggleBookmark(bmKey)}
            className={`p-1.5 rounded-lg border ${bookmarks.includes(bmKey) ? 'neon-pill-active' : 'neon-pill text-muted'}`}
          >
            <Bookmark className="w-4 h-4" />
          </button>
        </div>
        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div>
            <h2 className="text-base font-extrabold text-primary">{selected.name}</h2>
            <div className="text-xs italic text-muted">
              {selected.itemType} •{' '}
              <span className={`font-bold not-italic ${RARITY_COLOR[selected.rarity] ?? 'text-text'}`}>
                {selected.rarity}
              </span>
              {selected.attunement !== 'No' ? ` (${selected.attunement})` : ''}
            </div>
          </div>
          <div className="flex items-center justify-between bg-bg/75 border border-border rounded-lg px-3 py-2 text-xs">
            <span className="text-muted">Suggested Shop Price</span>
            <span className="font-mono text-sm font-extrabold text-amber-400">
              {selected.suggestedPriceGp.toLocaleString()} gp
            </span>
          </div>
          <div className="text-[10px] text-muted">Source: {selected.source}</div>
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
            placeholder={`Search ${items.length} 5e14 magic items...`}
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <select value={rarity} onChange={(e) => setRarity(e.target.value)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            {RARITIES.map((r) => <option key={r} value={r}>{r === 'All' ? 'All Rarities' : r}</option>)}
          </select>
          <select value={attuneOnly} onChange={(e) => setAttuneOnly(e.target.value as typeof attuneOnly)} className="neon-input rounded-lg px-2 py-1 text-[11px]">
            <option value="all">Attunement: Any</option>
            <option value="yes">Requires Attunement</option>
            <option value="no">No Attunement</option>
          </select>
        </div>

        {/* Instant DM Magic Shop Stock Generator */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            onClick={() => setStockMode(null)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 border ${
              !stockMode ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            Full Catalog ({items.length})
          </button>
          {(['village', 'town', 'city', 'arcane'] as const).map((tier) => (
            <button
              key={tier}
              onClick={() => generateShopStock(tier)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold capitalize shrink-0 border flex items-center gap-1 ${
                stockMode === tier ? 'neon-pill-active' : 'neon-pill'
              }`}
            >
              <RefreshCw className="w-2.5 h-2.5" /> {tier} Shop
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.slice(0, 120).map((it) => (
          <button
            key={it.id}
            onClick={() => setSelected(it)}
            className="w-full text-left neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                <Gem className="w-3.5 h-3.5 text-secondary shrink-0" />
                {it.name}
              </div>
              <div className="text-[10px] text-muted truncate mt-0.5">
                <span className={RARITY_COLOR[it.rarity] ?? 'text-text'}>{it.rarity}</span> • {it.itemType}
                {it.attunement !== 'No' ? ' • Attune' : ''}
              </div>
            </div>
            <span className="font-mono text-[11px] font-bold text-amber-400 shrink-0">
              {it.suggestedPriceGp.toLocaleString()} gp
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
