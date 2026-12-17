import React, { useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Timer, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TimersTool: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { timers, startOrToggleTimer, resetTimer, addTimer, deleteTimer } = useApp();
  const [label, setLabel] = useState('');
  const [mins, setMins] = useState('3');
  const [secs, setSecs] = useState('0');
  const [showAdd, setShowAdd] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const total = (parseInt(mins, 10) || 0) * 60 + (parseInt(secs, 10) || 0);
    if (total < 5) return;
    addTimer(label || `Timer (${formatDuration(total)})`, total);
    setLabel('');
    setShowAdd(false);
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-primary" /> Quick Timers
          </h2>
          <p className="text-[10px] text-muted">
            Tap any card to start/pause. Timers keep running across all tools.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-semibold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="neon-card rounded-xl p-3 space-y-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Timer name (e.g. Spell Concentration, Trap)"
            className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-muted">Minutes</label>
              <input
                type="number"
                min={0}
                max={600}
                value={mins}
                onChange={(e) => setMins(e.target.value)}
                className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] text-muted">Seconds</label>
              <input
                type="number"
                min={0}
                max={59}
                value={secs}
                onChange={(e) => setSecs(e.target.value)}
                className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1 rounded-lg neon-pill text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="px-3 py-1 rounded-lg neon-btn text-xs font-semibold">
              Add Timer Card
            </button>
          </div>
        </form>
      )}

      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
        {timers.map((t) => {
          const pct = t.durationSec > 0 ? Math.max(0, Math.min(100, (t.remainingSec / t.durationSec) * 100)) : 0;
          return (
            <div
              key={t.id}
              onClick={() => startOrToggleTimer(t.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') startOrToggleTimer(t.id);
              }}
              className={`neon-card rounded-xl p-2.5 cursor-pointer select-none flex flex-col justify-between gap-2 ${
                t.running ? 'neon-card-active' : t.completed ? 'border-success' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div className="text-xs font-semibold text-text leading-tight line-clamp-2">
                  {t.label}
                </div>
                <span
                  className={`p-1 rounded-md shrink-0 ${
                    t.running ? 'bg-primary text-white' : 'bg-surface-2 text-primary'
                  }`}
                >
                  {t.running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </span>
              </div>

              <div className="font-mono text-2xl font-extrabold tracking-wider text-center py-1 text-text">
                {formatDuration(t.remainingSec)}
              </div>

              <div className="w-full h-1.5 rounded-full bg-bg overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[10px] font-mono text-muted">
                  {t.running ? 'RUNNING' : t.completed ? 'DONE!' : `SET ${formatDuration(t.durationSec)}`}
                </span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => resetTimer(t.id)}
                    className="p-1 rounded text-muted hover:text-text"
                    title="Reset timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  {!t.isPreset && (
                    <button
                      onClick={() => deleteTimer(t.id)}
                      className="p-1 rounded text-muted hover:text-danger"
                      title="Delete timer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
