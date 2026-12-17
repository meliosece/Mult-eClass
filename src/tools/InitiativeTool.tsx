import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ChevronLeft,
  ChevronRight,
  Dices,
  Heart,
  Plus,
  Save,
  Shield,
  Skull,
  Swords,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { CONDITIONS_5E14 } from '../state/toolRegistry';
import { dataLoader } from '../services/dataLoader';
import { MonsterEntry } from '../types/dnd';
import { Combatant } from '../types/app';

export const InitiativeTool: React.FC = () => {
  const {
    combatants,
    round,
    turnIndex,
    addCombatant,
    applyDamageOrHeal,
    toggleCondition,
    removeCombatant,
    sortCombatants,
    nextTurn,
    prevTurn,
    resetCombat,
    partyPresets,
    saveCurrentPartyPreset,
    loadPartyPreset,
    deletePartyPreset,
  } = useApp();

  const [panel, setPanel] = useState<'none' | 'add' | 'creatures' | 'party'>('none');
  const [monsters, setMonsters] = useState<MonsterEntry[]>([]);
  const [monsterSearch, setMonsterSearch] = useState('');
  const [spawnCount, setSpawnCount] = useState(1);

  // Quick Add state
  const [name, setName] = useState('');
  const [init, setInit] = useState('12');
  const [hp, setHp] = useState('24');
  const [ac, setAc] = useState('14');
  const [isPlayer, setIsPlayer] = useState(false);
  const [initConditions, setInitConditions] = useState<string[]>([]);

  // Party save name
  const [partyName, setPartyName] = useState('');

  // Damage/Heal Dialog state
  const [hpDialogTarget, setHpDialogTarget] = useState<Combatant | null>(null);
  const [hpAmount, setHpAmount] = useState('');
  const [hpMode, setHpMode] = useState<'damage' | 'heal' | 'temp'>('damage');

  // Condition modal state
  const [condDialogId, setCondDialogId] = useState<string | null>(null);

  useBackHandler(hpDialogTarget !== null || condDialogId !== null || panel !== 'none', () => {
    if (hpDialogTarget !== null) {
      setHpDialogTarget(null);
      setHpAmount('');
    } else if (condDialogId !== null) {
      setCondDialogId(null);
    } else if (panel !== 'none') {
      setPanel('none');
    }
  });

  useEffect(() => {
    if (panel === 'creatures' && monsters.length === 0) {
      dataLoader.bestiary().then(setMonsters);
    }
  }, [panel, monsters.length]);

  const filteredMonsters = useMemo(() => {
    const q = monsterSearch.trim().toLowerCase();
    const list = q
      ? monsters.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.type.toLowerCase().includes(q) ||
            m.cr.toLowerCase() === q
        )
      : monsters;
    return list.slice(0, 35);
  }, [monsters, monsterSearch]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const maxHpVal = Math.max(1, parseInt(hp, 10) || 10);
    addCombatant({
      name: name.trim(),
      initiative: parseInt(init, 10) || 10,
      dexMod: 0,
      maxHp: maxHpVal,
      currentHp: maxHpVal,
      tempHp: 0,
      totalDamageTaken: 0,
      ac: Math.max(1, parseInt(ac, 10) || 10),
      conditions: initConditions,
      isPlayer,
    });
    setName('');
    setInitConditions([]);
    setPanel('none');
  };

  const spawnPresetMonster = (m: MonsterEntry) => {
    const dexMod = Math.floor((m.dex - 10) / 2);
    for (let i = 0; i < spawnCount; i++) {
      const roll = Math.floor(Math.random() * 20) + 1 + dexMod;
      addCombatant({
        name: spawnCount > 1 ? `${m.name} #${i + 1}` : m.name,
        initiative: roll,
        dexMod,
        maxHp: m.hp,
        currentHp: m.hp,
        tempHp: 0,
        totalDamageTaken: 0,
        ac: m.ac,
        conditions: [],
        isPlayer: false,
        notes: `CR ${m.cr} • ${m.speed}`,
        monsterId: m.id,
      });
    }
  };

  const handleSubmitHpDialog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hpDialogTarget) return;
    const amt = parseInt(hpAmount, 10) || 0;
    if (amt > 0) {
      applyDamageOrHeal(hpDialogTarget.id, amt, hpMode);
    }
    setHpAmount('');
    setHpDialogTarget(null);
  };

  // Sync live combatant inside HP modal
  const liveHpTarget = hpDialogTarget
    ? combatants.find((c) => c.id === hpDialogTarget.id) ?? hpDialogTarget
    : null;
  const condTarget = condDialogId ? combatants.find((c) => c.id === condDialogId) ?? null : null;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Combat Control Bar */}
      <div className="shrink-0 p-2.5 bg-surface/80 border-b border-border space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-primary/20 border border-primary text-xs font-mono font-bold text-primary">
              RD {round}
            </span>
            <button
              onClick={prevTurn}
              className="p-1.5 rounded-lg neon-pill"
              title="Previous turn"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextTurn}
              className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={sortCombatants}
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-text"
              title="Sort by Initiative"
            >
              <ArrowDownWideNarrow className="w-4 h-4" />
            </button>
            <button
              onClick={resetCombat}
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
              title="Clear encounter"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Drawers */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => setPanel(panel === 'add' ? 'none' : 'add')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border ${
              panel === 'add' ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Quick Add
          </button>
          <button
            onClick={() => setPanel(panel === 'creatures' ? 'none' : 'creatures')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border ${
              panel === 'creatures' ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <Skull className="w-3.5 h-3.5" /> Creatures
          </button>
          <button
            onClick={() => setPanel(panel === 'party' ? 'none' : 'party')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border ${
              panel === 'party' ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Party
          </button>
        </div>

        {/* Quick Add Form */}
        {panel === 'add' && (
          <form onSubmit={handleQuickAdd} className="neon-card rounded-xl p-2.5 space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g. Goblin Boss, Thorin)"
                className="flex-1 neon-input rounded-lg px-2 py-1.5 text-xs"
                required
              />
              <button
                type="button"
                onClick={() => setIsPlayer((p) => !p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  isPlayer ? 'bg-success/20 border-success text-success' : 'bg-danger/20 border-danger text-danger'
                }`}
              >
                {isPlayer ? 'PC' : 'FOE'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="text-[10px] text-muted">Initiative</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={init}
                    onChange={(e) => setInit(e.target.value)}
                    className="w-full neon-input rounded-lg px-2 py-1 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setInit(String(Math.floor(Math.random() * 20) + 1))}
                    className="px-1.5 rounded-lg neon-pill text-primary"
                    title="Roll d20"
                  >
                    <Dices className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[10px] text-muted">Max HP</label>
                <input
                  type="number"
                  value={hp}
                  onChange={(e) => setHp(e.target.value)}
                  className="w-full neon-input rounded-lg px-2 py-1 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-muted">AC</label>
                <input
                  type="number"
                  value={ac}
                  onChange={(e) => setAc(e.target.value)}
                  className="w-full neon-input rounded-lg px-2 py-1 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {CONDITIONS_5E14.slice(0, 8).map((c) => {
                const active = initConditions.includes(c.name);
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() =>
                      setInitConditions((prev) =>
                        active ? prev.filter((x) => x !== c.name) : [...prev, c.name]
                      )
                    }
                    className={`px-1.5 py-0.5 rounded text-[10px] border ${
                      active ? 'neon-pill-active' : 'neon-pill text-muted'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
            <button type="submit" className="w-full py-1.5 rounded-lg neon-btn text-xs font-bold">
              Add to Initiative Order
            </button>
          </form>
        )}

        {/* Preset Bestiary Creatures Drawer */}
        {panel === 'creatures' && (
          <div className="neon-card rounded-xl p-2.5 space-y-2 max-h-56 flex flex-col">
            <div className="flex gap-1.5 items-center">
              <input
                type="text"
                value={monsterSearch}
                onChange={(e) => setMonsterSearch(e.target.value)}
                placeholder="Search 5e14 Bestiary (Goblin, Wolf, Lich...)"
                className="flex-1 neon-input rounded-lg px-2 py-1 text-xs"
              />
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    onClick={() => setSpawnCount(n)}
                    className={`px-1.5 py-1 rounded text-[10px] font-mono font-bold ${
                      spawnCount === n ? 'neon-pill-active' : 'neon-pill'
                    }`}
                  >
                    x{n}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-y-auto space-y-1 pr-1">
              {filteredMonsters.map((m) => (
                <button
                  key={m.id}
                  onClick={() => spawnPresetMonster(m)}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg bg-bg/70 hover:border-primary border border-border text-left text-xs"
                >
                  <span className="font-semibold text-text truncate">{m.name}</span>
                  <span className="font-mono text-[10px] text-muted shrink-0 ml-2">
                    CR {m.cr} • HP {m.hp} • AC {m.ac}
                  </span>
                </button>
              ))}
              {filteredMonsters.length === 0 && (
                <div className="text-center py-3 text-[11px] text-muted">Loading bestiary...</div>
              )}
            </div>
          </div>
        )}

        {/* Party Presets Drawer */}
        {panel === 'party' && (
          <div className="neon-card rounded-xl p-2.5 space-y-2 max-h-56 overflow-y-auto">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="Save current PCs as preset..."
                className="flex-1 neon-input rounded-lg px-2 py-1 text-xs"
              />
              <button
                onClick={() => {
                  saveCurrentPartyPreset(partyName || 'My Party');
                  setPartyName('');
                }}
                className="px-2.5 py-1 rounded-lg neon-btn text-xs font-semibold flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
            <div className="space-y-1.5">
              {partyPresets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-bg/70 border border-border"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-text truncate">{p.name}</div>
                    <div className="text-[10px] text-muted truncate">
                      {p.members.map((m) => m.name).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        loadPartyPreset(p.id);
                        setPanel('none');
                      }}
                      className="px-2 py-1 rounded-lg neon-pill-active text-[11px] font-bold"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => deletePartyPreset(p.id)}
                      className="p-1 text-muted hover:text-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Initiative List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {combatants.length === 0 ? (
          <div className="neon-card rounded-xl p-6 text-center space-y-2">
            <Swords className="w-8 h-8 text-primary mx-auto opacity-80" />
            <div className="text-sm font-bold text-text">No Combatants Yet</div>
            <p className="text-xs text-muted">
              Load a saved Party, spawn preset 5e14 Creatures, or tap Quick Add. Tap any combatant&apos;s HP to record damage and track Total Damage + Remaining HP!
            </p>
          </div>
        ) : (
          combatants.map((c, idx) => {
            const isActive = idx === turnIndex;
            const hpPct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.currentHp / c.maxHp) * 100)) : 0;
            const isDead = c.currentHp <= 0;
            return (
              <div
                key={c.id}
                className={`neon-card rounded-xl p-2.5 space-y-1.5 transition ${
                  isActive ? 'neon-card-active ring-1 ring-primary' : ''
                } ${isDead ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  {/* Initiative Badge + Name */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg font-mono font-extrabold text-sm flex items-center justify-center shrink-0 border ${
                        isActive
                          ? 'bg-primary text-white border-primary shadow-neon-sm'
                          : 'bg-bg text-primary border-border'
                      }`}
                    >
                      {c.initiative}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-text truncate">{c.name}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                            c.isPlayer ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'
                          }`}
                        >
                          {c.isPlayer ? 'PC' : 'FOE'}
                        </span>
                      </div>
                      <div className="text-[10px] text-muted flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-0.5 font-mono">
                          <Shield className="w-3 h-3 text-secondary" /> AC {c.ac}
                        </span>
                        <span className="font-mono text-danger">
                          DMG: <strong>{c.totalDamageTaken}</strong>
                        </span>
                        {c.tempHp > 0 && (
                          <span className="font-mono text-accent">+{c.tempHp} tmp</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pressable HP Pill -> Opens Damage / Heal Dialog */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setHpDialogTarget(c);
                        setHpMode('damage');
                        setHpAmount('');
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-extrabold flex items-center gap-1 transition active:scale-95 ${
                        isDead
                          ? 'bg-danger/25 border-danger text-danger'
                          : hpPct <= 50
                          ? 'bg-primary/20 border-primary text-text'
                          : 'bg-success/15 border-success/60 text-text'
                      }`}
                      title="Tap to input damage taken or healing"
                    >
                      <Heart className="w-3.5 h-3.5 text-primary" />
                      <span>
                        {c.currentHp}/{c.maxHp}
                      </span>
                    </button>
                    <button
                      onClick={() => removeCombatant(c.id)}
                      className="p-1 text-muted hover:text-danger"
                      title="Remove combatant"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* HP Progress Bar */}
                <div className="w-full h-1.5 rounded-full bg-bg overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      hpPct > 50 ? 'bg-success' : hpPct > 25 ? 'bg-amber-400' : 'bg-danger'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>

                {/* Conditions Row */}
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {c.conditions.map((cond) => (
                    <button
                      key={cond}
                      onClick={() => toggleCondition(c.id, cond)}
                      className="px-1.5 py-0.5 rounded bg-secondary/25 border border-secondary/60 text-[10px] font-semibold text-text flex items-center gap-1"
                    >
                      {cond} <X className="w-2.5 h-2.5" />
                    </button>
                  ))}
                  <button
                    onClick={() => setCondDialogId(c.id)}
                    className="px-1.5 py-0.5 rounded border border-dashed border-border text-[10px] text-muted hover:text-text hover:border-primary"
                  >
                    + Condition
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* HP Damage / Heal Dialog */}
      {liveHpTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setHpDialogTarget(null)}
        >
          <form
            onSubmit={handleSubmitHpDialog}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs neon-card neon-card-active rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-text truncate">{liveHpTarget.name}</div>
              <button type="button" onClick={() => setHpDialogTarget(null)} className="text-muted">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Stats: Remaining HP & Total Damage Taken */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-bg/80 border border-border rounded-xl p-2 text-center">
                <div className="text-[10px] uppercase text-muted">Remaining HP</div>
                <div className="font-mono text-xl font-extrabold text-success">
                  {liveHpTarget.currentHp}
                  <span className="text-xs text-muted">/{liveHpTarget.maxHp}</span>
                </div>
              </div>
              <div className="bg-bg/80 border border-danger/50 rounded-xl p-2 text-center">
                <div className="text-[10px] uppercase text-muted">Total Damage</div>
                <div className="font-mono text-xl font-extrabold text-danger">
                  {liveHpTarget.totalDamageTaken}
                </div>
              </div>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-3 gap-1">
              {(['damage', 'heal', 'temp'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setHpMode(m)}
                  className={`py-1.5 rounded-lg text-xs font-bold capitalize border ${
                    hpMode === m ? 'neon-pill-active' : 'neon-pill'
                  }`}
                >
                  {m === 'temp' ? 'Temp HP' : m}
                </button>
              ))}
            </div>

            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              autoFocus
              value={hpAmount}
              onChange={(e) => setHpAmount(e.target.value)}
              placeholder={
                hpMode === 'damage'
                  ? 'Enter damage taken...'
                  : hpMode === 'heal'
                  ? 'Enter HP healed...'
                  : 'Enter Temp HP...'
              }
              className="w-full neon-input rounded-xl px-3 py-2.5 text-center font-mono text-lg font-extrabold"
            />

            {/* Quick tap numbers */}
            <div className="grid grid-cols-5 gap-1">
              {[2, 5, 10, 15, 25].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setHpAmount(String((parseInt(hpAmount, 10) || 0) + n))}
                  className="py-1 rounded-lg neon-pill font-mono text-xs font-bold hover:border-primary"
                >
                  +{n}
                </button>
              ))}
            </div>

            {hpMode === 'damage' && (parseInt(hpAmount, 10) || 0) > 0 && (
              <div className="text-[11px] font-mono text-center text-muted">
                After hit: Total Dmg{' '}
                <strong className="text-danger">
                  {liveHpTarget.totalDamageTaken + (parseInt(hpAmount, 10) || 0)}
                </strong>{' '}
                • Remaining HP{' '}
                <strong className="text-text">
                  {Math.max(
                    0,
                    liveHpTarget.currentHp -
                      Math.max(0, (parseInt(hpAmount, 10) || 0) - liveHpTarget.tempHp)
                  )}
                </strong>
              </div>
            )}

            <button type="submit" className="w-full py-2 rounded-xl neon-btn text-xs font-extrabold uppercase">
              Apply {hpMode === 'damage' ? 'Damage' : hpMode === 'heal' ? 'Healing' : 'Temp HP'}
            </button>
          </form>
        </div>
      )}

      {/* Condition Selector Modal */}
      {condTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCondDialogId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[80vh] flex flex-col neon-card neon-card-active rounded-2xl p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-text">Conditions — {condTarget.name}</div>
              <button onClick={() => setCondDialogId(null)} className="text-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-1.5 pr-1">
              {CONDITIONS_5E14.map((cond) => {
                const active = condTarget.conditions.includes(cond.name);
                return (
                  <button
                    key={cond.name}
                    onClick={() => toggleCondition(condTarget.id, cond.name)}
                    className={`w-full text-left p-2 rounded-lg border transition ${
                      active ? 'bg-primary/20 border-primary' : 'bg-bg/70 border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="text-xs font-bold text-text flex items-center justify-between">
                      <span>{cond.name}</span>
                      {active && <span className="text-[10px] text-primary">ACTIVE</span>}
                    </div>
                    <div className="text-[10px] text-muted mt-0.5">{cond.summary}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
