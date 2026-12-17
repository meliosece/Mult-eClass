import React, { useState } from 'react';
import { Dices, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { DiceRollRecord } from '../types/app';

const POLYHEDRALS = [4, 6, 8, 10, 12, 20, 100];

/**
 * Pure safe dice expression evaluator (zero eval/Function).
 * Supports expressions like: "1d20+5", "2d6+1d4+3", "4d6kh3", "2d20kl1-1", "8d6".
 */
export function rollFormula(
  formula: string,
  mode: 'normal' | 'advantage' | 'disadvantage' = 'normal'
): { total: number; breakdown: string; isCrit?: boolean; isFumble?: boolean } {
  const clean = formula.toLowerCase().replace(/\s+/g, '');
  const tokens = clean.match(/[+-]?[^+-]+/g);
  if (!tokens || tokens.length === 0) {
    return { total: 0, breakdown: 'Invalid formula' };
  }

  let total = 0;
  const parts: string[] = [];
  let isCrit = false;
  let isFumble = false;

  for (const rawTok of tokens) {
    const sign = rawTok.startsWith('-') ? -1 : 1;
    const tok = rawTok.replace(/^[+-]/, '');
    const diceMatch = tok.match(/^(\d*)d(\d+)(?:k(h|l)(\d+))?$/);
    if (diceMatch) {
      const count = Math.min(100, Math.max(1, parseInt(diceMatch[1] || '1', 10)));
      const sides = Math.min(1000, Math.max(2, parseInt(diceMatch[2], 10)));
      const keepMode = diceMatch[3] as 'h' | 'l' | undefined;
      const keepN = diceMatch[4] ? Math.min(count, Math.max(1, parseInt(diceMatch[4], 10))) : count;

      // Apply advantage/disadvantage on single d20 term
      if (count === 1 && sides === 20 && !keepMode && mode !== 'normal') {
        const r1 = Math.floor(Math.random() * 20) + 1;
        const r2 = Math.floor(Math.random() * 20) + 1;
        const chosen = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
        if (chosen === 20) isCrit = true;
        if (chosen === 1) isFumble = true;
        total += sign * chosen;
        parts.push(`${sign < 0 ? '-' : parts.length ? '+' : ''}[${r1},${r2}→${chosen}]`);
        continue;
      }

      const rolls: number[] = [];
      for (let i = 0; i < count; i++) {
        rolls.push(Math.floor(Math.random() * sides) + 1);
      }
      let kept = [...rolls];
      if (keepMode === 'h') {
        kept = [...rolls].sort((a, b) => b - a).slice(0, keepN);
      } else if (keepMode === 'l') {
        kept = [...rolls].sort((a, b) => a - b).slice(0, keepN);
      }
      if (count === 1 && sides === 20) {
        if (kept[0] === 20) isCrit = true;
        if (kept[0] === 1) isFumble = true;
      }
      const subSum = kept.reduce((a, b) => a + b, 0);
      total += sign * subSum;
      const rollList = rolls.length <= 8 ? `[${rolls.join(',')}]` : `[${rolls.length}d${sides}=${subSum}]`;
      parts.push(
        `${sign < 0 ? '-' : parts.length ? '+' : ''}${rollList}${keepMode ? `→${subSum}` : ''}`
      );
    } else if (/^\d+$/.test(tok)) {
      const val = parseInt(tok, 10);
      total += sign * val;
      parts.push(`${sign < 0 ? '-' : parts.length ? '+' : ''}${val}`);
    }
  }

  return { total, breakdown: parts.join(' '), isCrit, isFumble };
}

export const DiceTool: React.FC = () => {
  const { diceHistory, diceMacros, addDiceRoll, clearDiceHistory, addDiceMacro, deleteDiceMacro } =
    useApp();
  const [count, setCount] = useState(1);
  const [mod, setMod] = useState(0);
  const [mode, setMode] = useState<'normal' | 'advantage' | 'disadvantage'>('normal');
  const [customFormula, setCustomFormula] = useState('1d20+5');
  const [macroLabel, setMacroLabel] = useState('');
  const [showAddMacro, setShowAddMacro] = useState(false);

  const executeRoll = (formula: string, rollMode = mode) => {
    const res = rollFormula(formula, rollMode);
    const rec: DiceRollRecord = {
      id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      formula,
      mode: rollMode,
      total: res.total,
      breakdown: res.breakdown,
      isCrit: res.isCrit,
      isFumble: res.isFumble,
      timestamp: Date.now(),
    };
    addDiceRoll(rec);
  };

  const rollQuickDie = (sides: number) => {
    const modStr = mod === 0 ? '' : mod > 0 ? `+${mod}` : `${mod}`;
    executeRoll(`${count}d${sides}${modStr}`, sides === 20 && count === 1 ? mode : 'normal');
  };

  const latest = diceHistory[0] ?? null;

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      {/* Latest Roll Hero */}
      <div
        className={`neon-card rounded-xl p-3 text-center ${
          latest?.isCrit
            ? 'border-success shadow-neon'
            : latest?.isFumble
            ? 'border-danger shadow-neon'
            : ''
        }`}
      >
        {latest ? (
          <>
            <div className="text-[10px] uppercase tracking-widest text-muted flex items-center justify-center gap-2">
              <span>{latest.formula}</span>
              {latest.mode !== 'normal' && (
                <span className="px-1.5 py-0.2 rounded bg-secondary/20 text-secondary font-bold">
                  {latest.mode.toUpperCase()}
                </span>
              )}
              {latest.isCrit && <span className="text-success font-extrabold">NAT 20 CRIT!</span>}
              {latest.isFumble && <span className="text-danger font-extrabold">NAT 1 FUMBLE!</span>}
            </div>
            <div className="font-mono text-4xl font-black text-primary my-1">{latest.total}</div>
            <div className="font-mono text-[11px] text-muted truncate">{latest.breakdown}</div>
          </>
        ) : (
          <div className="py-2 text-xs text-muted flex items-center justify-center gap-2">
            <Dices className="w-5 h-5 text-primary" /> Tap any die below to roll
          </div>
        )}
      </div>

      {/* Count, Modifier & Adv/Disadv Controls */}
      <div className="neon-card rounded-xl p-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center justify-between bg-bg/70 border border-border rounded-lg px-2 py-1">
            <span className="text-[11px] text-muted">Dice</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCount((c) => Math.max(1, c - 1))}
                className="w-6 h-6 rounded neon-pill font-bold text-xs"
              >
                -
              </button>
              <span className="font-mono font-bold text-xs w-5 text-center">{count}</span>
              <button
                onClick={() => setCount((c) => Math.min(20, c + 1))}
                className="w-6 h-6 rounded neon-pill font-bold text-xs"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between bg-bg/70 border border-border rounded-lg px-2 py-1">
            <span className="text-[11px] text-muted">Mod</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setMod((m) => Math.max(-20, m - 1))}
                className="w-6 h-6 rounded neon-pill font-bold text-xs"
              >
                -
              </button>
              <span className="font-mono font-bold text-xs w-6 text-center">
                {mod >= 0 ? `+${mod}` : mod}
              </span>
              <button
                onClick={() => setMod((m) => Math.min(30, m + 1))}
                className="w-6 h-6 rounded neon-pill font-bold text-xs"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(['disadvantage', 'normal', 'advantage'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`py-1 rounded-lg text-[11px] font-bold uppercase border ${
                mode === m ? 'neon-pill-active' : 'neon-pill text-muted'
              }`}
            >
              {m === 'disadvantage' ? 'Disadv' : m === 'advantage' ? 'Adv' : 'Normal'}
            </button>
          ))}
        </div>

        {/* Polyhedral Buttons */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
          {POLYHEDRALS.map((d) => (
            <button
              key={d}
              onClick={() => rollQuickDie(d)}
              className={`py-2.5 rounded-xl font-mono font-extrabold text-sm border transition active:scale-95 ${
                d === 20
                  ? 'neon-btn'
                  : 'bg-surface-2 border-border hover:border-primary text-text'
              }`}
            >
              d{d}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Formula Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (customFormula.trim()) executeRoll(customFormula.trim(), mode);
        }}
        className="flex gap-1.5"
      >
        <input
          type="text"
          value={customFormula}
          onChange={(e) => setCustomFormula(e.target.value)}
          placeholder="Formula: 2d6+4, 4d6kh3, 8d6"
          className="flex-1 neon-input rounded-lg px-2.5 py-1.5 text-xs font-mono"
        />
        <button type="submit" className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold">
          Roll
        </button>
      </form>

      {/* Saved Macros */}
      <div className="neon-card rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Saved Roll Macros
          </span>
          <button
            onClick={() => setShowAddMacro((s) => !s)}
            className="text-[11px] text-secondary flex items-center gap-0.5 font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {showAddMacro && (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={macroLabel}
              onChange={(e) => setMacroLabel(e.target.value)}
              placeholder="Label (e.g. Smite)"
              className="flex-1 neon-input rounded px-2 py-1 text-xs"
            />
            <button
              onClick={() => {
                if (macroLabel.trim() && customFormula.trim()) {
                  addDiceMacro(macroLabel.trim(), customFormula.trim());
                  setMacroLabel('');
                  setShowAddMacro(false);
                }
              }}
              className="px-2.5 py-1 rounded neon-btn text-xs font-bold"
            >
              Save
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {diceMacros.map((mac) => (
            <div
              key={mac.id}
              className="flex items-center rounded-lg bg-bg/80 border border-border overflow-hidden"
            >
              <button
                onClick={() => executeRoll(mac.formula, mode)}
                className="px-2.5 py-1 text-xs hover:bg-primary/15 transition"
              >
                <span className="font-semibold text-text">{mac.label}</span>{' '}
                <span className="font-mono text-[10px] text-primary">{mac.formula}</span>
              </button>
              <button
                onClick={() => deleteDiceMacro(mac.id)}
                className="px-1.5 py-1 text-muted hover:text-danger border-l border-border"
                title="Remove macro"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Roll History */}
      {diceHistory.length > 0 && (
        <div className="neon-card rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Roll History ({diceHistory.length})
            </span>
            <button
              onClick={clearDiceHistory}
              className="text-[10px] text-muted hover:text-danger flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Clear
            </button>
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
            {diceHistory.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between px-2 py-1 rounded bg-bg/60 border border-border/60 text-xs"
              >
                <div className="min-w-0 truncate">
                  <span className="font-mono text-primary font-semibold">{h.formula}</span>
                  <span className="text-muted text-[10px] ml-2">{h.breakdown}</span>
                </div>
                <span
                  className={`font-mono font-extrabold ml-2 shrink-0 ${
                    h.isCrit ? 'text-success' : h.isFumble ? 'text-danger' : 'text-text'
                  }`}
                >
                  {h.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
