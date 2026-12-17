import React, { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function offsetMinutesTime(offsetMin: number): string {
  const d = new Date(Date.now() + offsetMin * 60_000);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export const AlarmsTool: React.FC = () => {
  const { alarms, addAlarm, toggleAlarm, deleteAlarm } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [label, setLabel] = useState('');
  const [time24, setTime24] = useState(() => offsetMinutesTime(30));
  const [repeatDaily, setRepeatDaily] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{2}:\d{2}$/.test(time24)) return;
    addAlarm(label || 'Session Alarm', time24, repeatDaily, notes);
    setLabel('');
    setNotes('');
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      {/* Live Real-Life Clock Banner */}
      <div className="neon-card rounded-xl p-3 flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-primary font-bold">
            Real-Life System Clock
          </div>
          <div className="font-mono text-3xl font-extrabold tracking-widest text-text mt-0.5">
            {pad2(now.getHours())}:{pad2(now.getMinutes())}
            <span className="text-lg text-secondary">:{pad2(now.getSeconds())}</span>
          </div>
          <div className="text-[11px] text-muted">
            {now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <BellRing className="w-8 h-8 text-primary opacity-80" />
      </div>

      {/* Quick Schedule Form */}
      <form onSubmit={handleAdd} className="neon-card rounded-xl p-3 space-y-2.5">
        <div className="text-xs font-bold text-text">Schedule Real-Life Notification</div>
        <div className="flex flex-wrap gap-1.5">
          {[15, 30, 60, 120].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTime24(offsetMinutesTime(m))}
              className="px-2 py-1 rounded-md neon-pill text-[11px] font-mono hover:border-primary"
            >
              +{m >= 60 ? `${m / 60}h` : `${m}m`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="time"
            value={time24}
            onChange={(e) => setTime24(e.target.value)}
            required
            className="neon-input rounded-lg px-2.5 py-1.5 text-sm font-mono font-bold"
          />
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (e.g. Bio Break, Session Wrap)"
            className="neon-input rounded-lg px-2.5 py-1.5 text-xs"
          />
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notification note..."
          className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={repeatDaily}
              onChange={(e) => setRepeatDaily(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            Repeat daily
          </label>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg neon-btn text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Set Alarm
          </button>
        </div>
      </form>

      {/* Scheduled Alarms List */}
      <div className="space-y-2">
        {alarms.length === 0 ? (
          <div className="text-center py-6 text-xs text-muted neon-card rounded-xl">
            No scheduled alarms yet. Add one above to receive Android &amp; in-app notifications at exact real-life times.
          </div>
        ) : (
          alarms.map((a) => (
            <div
              key={a.id}
              className={`neon-card rounded-xl p-3 flex items-center justify-between gap-2 ${
                a.enabled ? 'border-primary/60' : 'opacity-55'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-extrabold text-primary">{a.time24}</span>
                  <span className="text-xs font-bold text-text truncate">{a.label}</span>
                  {a.repeatDaily && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary/20 text-secondary font-semibold">
                      DAILY
                    </span>
                  )}
                </div>
                {a.notes && <div className="text-[11px] text-muted truncate mt-0.5">{a.notes}</div>}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleAlarm(a.id)}
                  className={`p-2 rounded-lg border ${
                    a.enabled ? 'neon-pill-active' : 'neon-pill text-muted'
                  }`}
                  title={a.enabled ? 'Disable alarm' : 'Enable alarm'}
                >
                  {a.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => deleteAlarm(a.id)}
                  className="p-2 rounded-lg neon-pill text-muted hover:text-danger"
                  title="Delete alarm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
