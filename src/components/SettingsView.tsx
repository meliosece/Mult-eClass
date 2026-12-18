import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowDownAZ,
  ArrowUp,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Maximize2,
  MonitorSmartphone,
  Palette,
  Pin,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sun,
  Upload,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { THEMES } from '../themes/themes';
import { DEFAULT_TOOL_ORDER, TOOL_MAP, getOrderedToolIds } from '../state/toolRegistry';
import { DockPosition, ToolId } from '../types/app';
import { UI_SCALE_MAX, UI_SCALE_MIN } from '../services/displayMode';
import { ToolIcon } from './ToolIcon';
import { runRuntimeSecurityChecks, SecurityCheckResult } from '../services/security';
import { exportAllLocalData, importAllLocalData } from '../services/storage';
import { dataLoader } from '../services/dataLoader';
import { APP_VERSION_TAG } from '../version';

const DOCK_OPTIONS: { id: DockPosition; label: string }[] = [
  { id: 'bottom', label: 'Bottom Bar' },
  { id: 'top', label: 'Top Banner' },
  { id: 'left', label: 'Left Sidebar' },
  { id: 'right', label: 'Right Sidebar' },
  { id: 'floating', label: 'Floating Side Boxes' },
  { id: 'hidden', label: 'Hidden' },
];

const SCALE_PRESETS: { value: number; label: string }[] = [
  { value: 80, label: 'XS 80%' },
  { value: 100, label: 'M 100%' },
  { value: 120, label: 'L 120%' },
  { value: 140, label: 'XL 140%' },
];

export const SettingsView: React.FC = () => {
  const { settings, isLandscape, updateSettings, togglePinTool, resetSettings, showToast } = useApp();
  const [checks, setChecks] = useState<SecurityCheckResult[]>([]);
  const [manifest, setManifest] = useState<Record<string, unknown> | null>(null);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    setChecks(runRuntimeSecurityChecks());
    dataLoader.manifest().then((m) => setManifest(m));
  }, []);

  const orderedToolList = getOrderedToolIds(settings);

  const moveTool = (index: number, delta: -1 | 1) => {
    const next = [...settings.toolOrder];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateSettings({ toolOrder: next, sortToolsAlphabetically: false });
  };

  const reorderToolByDrop = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const next = [...settings.toolOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateSettings({ toolOrder: next, sortToolsAlphabetically: false });
  };

  const applyAlphabeticalOrderOnce = () => {
    const sorted = [...settings.toolOrder].sort((a, b) =>
      (TOOL_MAP[a]?.shortName ?? a).localeCompare(TOOL_MAP[b]?.shortName ?? b, undefined, {
        sensitivity: 'base',
      })
    );
    updateSettings({ toolOrder: sorted, sortToolsAlphabetically: false });
  };

  const toggleVisibility = (id: ToolId) => {
    const hidden = settings.hiddenTools.includes(id);
    updateSettings({
      hiddenTools: hidden
        ? settings.hiddenTools.filter((t) => t !== id)
        : [...settings.hiddenTools, id],
    });
  };

  const handleExport = () => {
    const json = exportAllLocalData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mult-eclass-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup Exported', 'Saved local Mult-eClass data JSON file.');
  };

  const handleImport = () => {
    const res = importAllLocalData(importText);
    if (res.ok) {
      showToast('Backup Restored', `Imported ${res.count} datasets. Reloading...`);
      setTimeout(() => window.location.reload(), 600);
    } else {
      showToast('Import Failed', res.error ?? 'Invalid backup JSON.');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-3 pb-8 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-wide text-text">Settings &amp; Workspace</h2>
            <span className="px-1.5 py-0.5 rounded-md bg-primary/15 border border-primary/40 text-[10px] font-mono font-bold text-primary">
              {APP_VERSION_TAG}
            </span>
          </div>
          <p className="text-[11px] text-muted">Customize cyberpunk neon themes, landscape display, tool cards, dock &amp; security</p>
        </div>
        <button
          onClick={resetSettings}
          className="px-2.5 py-1.5 rounded-lg neon-pill text-xs flex items-center gap-1 hover:border-danger shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Landscape Mode, Full-Screen & Tool Card Scaling */}
      <section className="neon-card rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <MonitorSmartphone className="w-4 h-4" /> Landscape &amp; Display Sizing
          </div>
          {isLandscape && (
            <span className="px-2 py-0.5 rounded-full bg-success/15 border border-success/40 text-[10px] font-semibold text-success">
              Landscape Active
            </span>
          )}
        </div>

        <label className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-bg/60 border border-border cursor-pointer hover:border-primary/60 transition">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Maximize2 className="w-3.5 h-3.5 text-primary shrink-0" />
              Full-Screen Landscape (Use Entire Screen)
            </div>
            <div className="text-[10px] text-muted mt-0.5">
              Hides Android system bars and expands across camera notch / cutout edges in landscape so no screen space is left unused.
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Full-Screen Landscape"
            checked={settings.landscapeFullscreen}
            onChange={(e) => updateSettings({ landscapeFullscreen: e.target.checked })}
            className="mt-0.5 accent-[var(--primary)] w-4 h-4 shrink-0"
          />
        </label>

        <label className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-bg/60 border border-border cursor-pointer hover:border-primary/60 transition">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <EyeOff className="w-3.5 h-3.5 text-secondary shrink-0" />
              Hide Tool Descriptions
            </div>
            <div className="text-[10px] text-muted mt-0.5">
              Keep only the icon and name on Home tool cards so more tools fit cleanly on screen.
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Hide Tool Descriptions"
            checked={settings.hideToolDescriptions}
            onChange={(e) => updateSettings({ hideToolDescriptions: e.target.checked })}
            className="mt-0.5 accent-[var(--primary)] w-4 h-4 shrink-0"
          />
        </label>

        <label className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-bg/60 border border-border cursor-pointer hover:border-primary/60 transition">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              Keep Screen Awake
            </div>
            <div className="text-[10px] text-muted mt-0.5">
              Prevents the display from sleeping during tabletop sessions (also toggleable from the side bar).
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Keep Screen Awake setting"
            checked={settings.keepScreenAwake}
            onChange={(e) => updateSettings({ keepScreenAwake: e.target.checked })}
            className="mt-0.5 accent-[var(--primary)] w-4 h-4 shrink-0"
          />
        </label>

        <div className="p-2.5 rounded-lg bg-bg/60 border border-border space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Sliders className="w-3.5 h-3.5 text-primary shrink-0" />
              Tool &amp; UI Size Scale
            </div>
            <span
              data-testid="tool-scale-value"
              className="px-2 py-0.5 rounded bg-surface-2 border border-border text-[11px] font-mono font-bold text-primary"
            >
              {settings.toolScale}%
            </span>
          </div>
          <input
            type="range"
            min={UI_SCALE_MIN}
            max={UI_SCALE_MAX}
            step={5}
            aria-label="Tool and UI size scale"
            value={settings.toolScale}
            onChange={(e) => updateSettings({ toolScale: Number(e.target.value) })}
            className="w-full neon-range"
          />
          <div className="grid grid-cols-4 gap-1.5">
            {SCALE_PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => updateSettings({ toolScale: p.value })}
                className={`py-1 rounded-lg text-[11px] font-semibold border transition ${
                  settings.toolScale === p.value ? 'neon-pill-active' : 'neon-pill'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Theme Selector */}
      <section className="neon-card rounded-xl p-3 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          <Palette className="w-4 h-4" /> Cyberpunk &amp; Reading Themes
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => updateSettings({ theme: t.id })}
                className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition ${
                  active
                    ? 'border-primary bg-primary/15 shadow-neon-sm'
                    : 'border-border bg-bg/60 hover:border-primary/60'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-text">{t.name}</div>
                  <div className="text-[10px] text-muted">{t.tagline}</div>
                </div>
                <div className="flex items-center gap-1">
                  {t.preview.map((hex, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-full border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pinned Dock & Layout */}
      <section className="neon-card rounded-xl p-3 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-primary">
          Pinned Tools Dock &amp; Split Layout
        </div>
        <div>
          <div className="text-[11px] text-muted mb-1.5">
            Pinned Quick-Access Position <span className="text-[10px]">(collapsible side bar in landscape unless Hidden)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {DOCK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => updateSettings({ dockPosition: opt.id })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                  settings.dockPosition === opt.id ? 'neon-pill-active' : 'neon-pill'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <div className="text-[11px] text-muted mb-1">Home Grid Columns</div>
            <div className="flex gap-1.5">
              {([3, 4] as const).map((cols) => (
                <button
                  key={cols}
                  onClick={() => updateSettings({ gridColumns: cols })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                    settings.gridColumns === cols ? 'neon-pill-active' : 'neon-pill'
                  }`}
                >
                  {cols} Cols
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-muted mb-1">Portrait Split Mode <span className="text-[10px]">(L/R in landscape)</span></div>
            <div className="flex gap-1.5">
              <button
                onClick={() => updateSettings({ splitDirection: 'vertical' })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  settings.splitDirection === 'vertical' ? 'neon-pill-active' : 'neon-pill'
                }`}
              >
                Top/Bot
              </button>
              <button
                onClick={() => updateSettings({ splitDirection: 'horizontal' })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  settings.splitDirection === 'horizontal' ? 'neon-pill-active' : 'neon-pill'
                }`}
              >
                Side/Side
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={settings.soundAlertsEnabled}
              onChange={(e) => updateSettings({ soundAlertsEnabled: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Timer Synth Chime
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={settings.hapticsEnabled}
              onChange={(e) => updateSettings({ hapticsEnabled: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Vibration / Haptics
          </label>
        </div>
      </section>

      {/* Tool Order, Alphabetical Mode, Visibility & Pinning */}
      <section className="neon-card rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs font-bold uppercase tracking-wider text-primary">
            Home Tools Order, Visibility &amp; Pins
          </div>
          <span className="text-[10px] text-muted">
            {settings.toolOrder.length - settings.hiddenTools.length} visible • {settings.pinnedTools.length} pinned
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-bg/60 border border-border">
          <label className="flex items-center gap-2 text-xs font-semibold text-text cursor-pointer">
            <input
              type="checkbox"
              aria-label="Sort tools alphabetically"
              checked={settings.sortToolsAlphabetically}
              onChange={(e) => updateSettings({ sortToolsAlphabetically: e.target.checked })}
              className="accent-[var(--primary)] w-4 h-4"
            />
            <ArrowDownAZ className="w-3.5 h-3.5 text-primary" />
            Always Show Tools Alphabetically (A–Z)
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={applyAlphabeticalOrderOnce}
              className="px-2 py-1 rounded-lg neon-pill text-[10px] font-semibold hover:border-primary"
              title="Reorder custom list A–Z so you can customize from alphabetical"
            >
              Sort List A–Z
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  toolOrder: [...DEFAULT_TOOL_ORDER],
                  sortToolsAlphabetically: false,
                })
              }
              className="px-2 py-1 rounded-lg neon-pill text-[10px] font-semibold hover:border-secondary"
              title="Restore default tool order"
            >
              Default Order
            </button>
          </div>
        </div>

        {settings.sortToolsAlphabetically && (
          <div className="text-[10px] text-muted px-1">
            Alphabetical mode is ON. Turn it off (or drag/move a tool) to arrange your own custom order.
          </div>
        )}

        <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
          {orderedToolList.map((id, idx) => {
            const meta = TOOL_MAP[id];
            if (!meta) return null;
            const hidden = settings.hiddenTools.includes(id);
            const pinned = settings.pinnedTools.includes(id);
            const customIdx = settings.toolOrder.indexOf(id);
            return (
              <div
                key={id}
                draggable={!settings.sortToolsAlphabetically}
                onDragStart={() => setDragIndex(customIdx)}
                onDragOver={(e) => {
                  if (!settings.sortToolsAlphabetically) e.preventDefault();
                }}
                onDrop={() => {
                  if (dragIndex !== null && !settings.sortToolsAlphabetically) {
                    reorderToolByDrop(dragIndex, customIdx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex items-center justify-between px-2 py-1.5 rounded-lg border ${
                  hidden ? 'border-border/40 bg-bg/40 opacity-55' : 'border-border bg-bg/70'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {!settings.sortToolsAlphabetically && (
                    <GripVertical className="w-3.5 h-3.5 text-muted/60 shrink-0 cursor-grab" />
                  )}
                  <ToolIcon name={meta.icon} className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-xs font-medium truncate">{meta.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => togglePinTool(id)}
                    title={pinned ? 'Unpin' : 'Pin to dock'}
                    className={`p-1 rounded ${pinned ? 'text-primary bg-primary/15' : 'text-muted'}`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => toggleVisibility(id)}
                    title={hidden ? 'Show on Home' : 'Hide from Home'}
                    className="p-1 rounded text-muted hover:text-text"
                  >
                    {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => moveTool(customIdx, -1)}
                    disabled={settings.sortToolsAlphabetically || idx === 0}
                    className="p-1 rounded text-muted hover:text-text disabled:opacity-30"
                    title="Move Up"
                    aria-label={`Move ${meta.shortName} up`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveTool(customIdx, 1)}
                    disabled={
                      settings.sortToolsAlphabetically || idx === orderedToolList.length - 1
                    }
                    className="p-1 rounded text-muted hover:text-text disabled:opacity-30"
                    title="Move Down"
                    aria-label={`Move ${meta.shortName} down`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Offline Security & Local Backup */}
      <section className="neon-card rounded-xl p-3 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success">
          <ShieldCheck className="w-4 h-4" /> Offline Security Verification
        </div>
        <div className="space-y-1.5">
          {checks.map((c) => (
            <div key={c.id} className="flex items-start gap-2 text-xs bg-bg/60 p-2 rounded-lg border border-border/60">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${c.passed ? 'text-success' : 'text-danger'}`}
              />
              <div>
                <div className="font-semibold text-text">{c.label}</div>
                <div className="text-[10px] text-muted">{c.detail}</div>
              </div>
            </div>
          ))}
        </div>

        {manifest && typeof manifest === 'object' && 'counts' in manifest && (
          <div className="text-[11px] bg-bg/60 p-2 rounded-lg border border-border/60 font-mono text-muted">
            <div className="text-text font-semibold mb-1">
              Offline 5e14 Data Bundle ({String(manifest.offlineBundleSizeMB ?? '?')} MB)
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
              {Object.entries(manifest.counts as Record<string, unknown>).map(([k, v]) => (
                <span key={k}>
                  {k}: <strong className="text-primary">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</strong>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            onClick={handleExport}
            className="px-3 py-1.5 rounded-lg neon-pill text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-primary" /> Export Local Backup
          </button>
          <button
            onClick={() => setShowImport((s) => !s)}
            className="px-3 py-1.5 rounded-lg neon-pill text-xs flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-secondary" /> Restore Backup
          </button>
        </div>
        {showImport && (
          <div className="space-y-2 pt-1">
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={4}
              placeholder="Paste exported mult-eclass-backup JSON..."
              className="w-full neon-input rounded-lg p-2 text-xs font-mono"
            />
            <button onClick={handleImport} className="px-3 py-1.5 rounded-lg neon-btn text-xs font-semibold">
              Validate &amp; Restore
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
