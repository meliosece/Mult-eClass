import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Store, Trash2 } from 'lucide-react';
import { dataLoader } from '../services/dataLoader';
import { ShopItem } from '../types/dnd';

interface CartEntry {
  item: ShopItem;
  qty: number;
}

function fmtGp(gp: number): string {
  if (gp >= 1) return `${Number(gp.toFixed(2))} gp`;
  if (gp >= 0.1) return `${Math.round(gp * 10)} sp`;
  return `${Math.round(gp * 100)} cp`;
}

export const BasicShopTool: React.FC = () => {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [priceMult, setPriceMult] = useState(1); // 0.8 = discount, 1 = standard, 1.25 = markup

  useEffect(() => {
    dataLoader.equipment().then((eq) => {
      const merged: ShopItem[] = [
        ...eq.shopItems,
        ...eq.weapons.map((w) => ({
          id: `wpn-${w.id}`,
          name: w.name,
          category: 'Weapons',
          cost: w.cost,
          costGp: w.costGp,
          weight: w.weight,
          description: `${w.category} • ${w.damage} ${w.damageType}${w.properties.length ? ` • ${w.properties.join(', ')}` : ''}`,
        })),
        ...eq.armor.map((a) => ({
          id: `arm-${a.id}`,
          name: a.name,
          category: 'Armor',
          cost: a.cost,
          costGp: a.costGp,
          weight: a.weight,
          description: `${a.category} Armor • AC ${a.acDisplay}${a.stealthDisadvantage ? ' • Stealth Disadv.' : ''}`,
        })),
      ];
      setItems(merged);
    });
  }, []);

  const categories = useMemo(() => {
    const s = new Set(items.map((i) => i.category));
    return ['All', ...Array.from(s).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (category !== 'All' && i.category !== category) return false;
      if (q && !i.name.toLowerCase().includes(q) && !i.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, category]);

  const addToCart = (item: ShopItem) => {
    setCart((prev) => {
      const exists = prev.find((e) => e.item.id === item.id);
      if (exists) return prev.map((e) => (e.item.id === item.id ? { ...e, qty: e.qty + 1 } : e));
      return [...prev, { item, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) => (e.item.id === id ? { ...e, qty: e.qty + delta } : e))
        .filter((e) => e.qty > 0)
    );
  };

  const cartTotalGp = cart.reduce((sum, e) => sum + e.item.costGp * e.qty * priceMult, 0);
  const cartCount = cart.reduce((s, e) => s + e.qty, 0);

  return (
    <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
      <div className="shrink-0 space-y-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${items.length} 5e14 gear, tools & goods...`}
              className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <button
            onClick={() => setShowCart((s) => !s)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border shrink-0 ${
              showCart || cartCount > 0 ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{cartCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex-1 neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>
          <select
            value={priceMult}
            onChange={(e) => setPriceMult(Number(e.target.value))}
            className="neon-input rounded-lg px-2 py-1 text-[11px] font-mono"
            title="Haggle / Market Markup"
          >
            <option value={0.5}>Sell (50%)</option>
            <option value={0.85}>Haggle (-15%)</option>
            <option value={1}>PHB (100%)</option>
            <option value={1.25}>Scarce (+25%)</option>
          </select>
        </div>
      </div>

      {showCart ? (
        <div className="flex-1 overflow-y-auto space-y-2">
          <div className="neon-card rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase text-muted">Cart Total ({Math.round(priceMult * 100)}%)</div>
              <div className="font-mono text-xl font-extrabold text-primary">{fmtGp(cartTotalGp)}</div>
            </div>
            <button
              onClick={() => setCart([])}
              className="px-2.5 py-1 rounded-lg neon-pill text-xs text-danger flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
          {cart.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted">Cart is empty. Tap + on any shop item.</div>
          ) : (
            cart.map(({ item, qty }) => (
              <div key={item.id} className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-text truncate">{item.name}</div>
                  <div className="text-[10px] font-mono text-secondary">
                    {fmtGp(item.costGp * priceMult)} each • Subtotal {fmtGp(item.costGp * qty * priceMult)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 rounded neon-pill flex items-center justify-center">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-xs font-bold w-5 text-center">{qty}</span>
                  <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 rounded neon-pill flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
          {filtered.slice(0, 120).map((it) => (
            <div key={it.id} className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                  <Store className="w-3 h-3 text-primary shrink-0" />
                  {it.name}
                </div>
                <div className="text-[10px] text-muted line-clamp-1 mt-0.5">{it.description}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <div className="font-mono text-xs font-extrabold text-primary">
                    {priceMult === 1 ? it.cost : fmtGp(it.costGp * priceMult)}
                  </div>
                  <div className="text-[9px] text-muted">{it.weight}</div>
                </div>
                <button
                  onClick={() => addToCart(it)}
                  className="p-1.5 rounded-lg neon-btn"
                  title="Add to cart"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
