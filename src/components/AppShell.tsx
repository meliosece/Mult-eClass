import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Columns2,
  Home,
  Minus,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { TOOL_MAP, TOOLS, getOrderedToolIds } from '../state/toolRegistry';
import { ToolId } from '../types/app';
import { UI_SCALE_MAX, UI_SCALE_MIN } from '../services/displayMode';
import { HomeGrid } from './HomeGrid';
import { SettingsView } from './SettingsView';
import { PinnedDock } from './PinnedDock';
import { ToolRenderer } from '../tools/ToolRenderer';
import { ToolIcon } from './ToolIcon';

export const AppShell: React.FC = () => {
  const {
    activeTool,
    secondaryTool,
    splitEnabled,
    isLandscape,
    homeSearchQuery,
    setHomeSearchQuery,
    openTool,
    toggleSplit,
    setSecondaryTool,
    swapSplitPanes,
    goBack,
    settings,
    updateSettings,
    increaseUiScale,
    decreaseUiScale,
    toggleKeepScreenAwake,
    runningTimersCount,
    toast,
    dismissToast,
  } = useApp();

  const [landscapeSearchOpen, setLandscapeSearchOpen] = useState(false);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  useBackHandler(landscapeSearchOpen, () => setLandscapeSearchOpen(false));

  // Close landscape search popover if device rotates back to portrait
  useEffect(() => {
    if (!isLandscape && landscapeSearchOpen) {
      setLandscapeSearchOpen(false);
    }
  }, [isLandscape, landscapeSearchOpen]);

  useEffect(() => {
    if (landscapeSearchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [landscapeSearchOpen]);

  const dockPos = settings.dockPosition;
  const activeTitle =
    activeTool === 'home'
      ? 'Mult-eClass'
      : activeTool === 'settings'
      ? 'Settings'
      : TOOL_MAP[activeTool]?.name ?? 'Tool';

  const quickSearchMatches = useMemo(() => {
    const q = homeSearchQuery.trim().toLowerCase();
    return getOrderedToolIds(settings)
      .filter((id) => !settings.hiddenTools.includes(id))
      .map((id) => TOOL_MAP[id])
      .filter(Boolean)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.shortName.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
  }, [settings, homeSearchQuery]);

  const handleSettingsToggle = () => {
    if (activeTool === 'settings') {
      if (!goBack()) {
        openTool('home');
      }
    } else {
      openTool('settings');
    }
  };

  const canIncreaseScale = settings.toolScale < UI_SCALE_MAX;
  const canDecreaseScale = settings.toolScale > UI_SCALE_MIN;

  const renderMainArea = () => {
    if (activeTool === 'home') return <HomeGrid />;
    if (activeTool === 'settings') return <SettingsView />;

    if (!splitEnabled) {
      return (
        <div className="h-full w-full overflow-hidden">
          <ToolRenderer toolId={activeTool} />
        </div>
      );
    }

    // In landscape mode, always split side-by-side (Left & Right)
    const isHorizontal = isLandscape || settings.splitDirection === 'horizontal';
    const ratio = Math.max(20, Math.min(80, settings.splitRatio ?? 50));

    const updateSplitFromPointer = (clientX: number, clientY: number) => {
      const box = splitContainerRef.current?.getBoundingClientRect();
      if (!box) return;
      const total = isHorizontal ? box.width : box.height;
      if (total <= 0) return;
      const offset = isHorizontal ? clientX - box.left : clientY - box.top;
      const nextPct = Math.max(20, Math.min(80, Math.round((offset / total) * 100)));
      updateSettings({ splitRatio: nextPct });
    };

    const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDraggingSplit(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore in jsdom
      }
      updateSplitFromPointer(e.clientX, e.clientY);
    };

    const handleDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingSplit) return;
      updateSplitFromPointer(e.clientX, e.clientY);
    };

    const handleDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingSplit) return;
      setDraggingSplit(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore in jsdom
      }
    };

    return (
      <div
        ref={splitContainerRef}
        data-testid="split-container"
        data-split-orientation={isHorizontal ? 'horizontal' : 'vertical'}
        data-split-ratio={ratio}
        className={`h-full w-full flex ${isHorizontal ? 'flex-row' : 'flex-col'} overflow-hidden`}
      >
        {/* Pane 1 (Top in portrait / Left in landscape) */}
        <div
          data-testid="split-pane-1"
          style={{ flexBasis: `${ratio}%`, flexGrow: 0, flexShrink: 0 }}
          className="min-h-0 min-w-0 flex flex-col overflow-hidden"
        >
          <div
            className={`px-2 ${
              isLandscape ? 'py-0.5' : 'py-1'
            } bg-surface-2/90 border-b border-border flex items-center justify-between gap-1 shrink-0`}
          >
            <select
              aria-label="Primary split pane tool"
              value={activeTool}
              onChange={(e) => openTool(e.target.value as ToolId, 1)}
              className="neon-input rounded px-1.5 py-0.5 text-[11px] font-semibold max-w-[165px]"
            >
              {TOOLS.map((t) => (
                <option key={t.id} value={t.id}>
                  1: {t.shortName}
                </option>
              ))}
            </select>
            <button
              onClick={swapSplitPanes}
              className="p-1 rounded text-muted hover:text-primary"
              title="Swap split panes"
              aria-label="Swap split panes"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <ToolRenderer toolId={activeTool} compact />
          </div>
        </div>

        {/* Resizable Neon Split Divider (drag to resize, double-click to reset 50/50) */}
        <div
          role="separator"
          aria-label="Resize split screen"
          aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
          aria-valuenow={ratio}
          aria-valuemin={20}
          aria-valuemax={80}
          data-testid="split-divider"
          onPointerDown={handleDividerPointerDown}
          onPointerMove={handleDividerPointerMove}
          onPointerUp={handleDividerPointerUp}
          onPointerCancel={handleDividerPointerUp}
          onDoubleClick={() => updateSettings({ splitRatio: 50 })}
          style={{ touchAction: 'none' }}
          title="Drag border to resize split screen (double-click to reset 50/50)"
          className={`${
            isHorizontal
              ? 'w-[10px] h-full cursor-col-resize flex-col'
              : 'h-[10px] w-full cursor-row-resize flex-row'
          } flex items-center justify-center shrink-0 select-none bg-bg/60 hover:bg-primary/15 transition relative z-20`}
        >
          <div
            className={`${
              isHorizontal
                ? 'w-[2px] h-full bg-gradient-to-b'
                : 'h-[2px] w-full bg-gradient-to-r'
            } from-primary via-secondary to-primary ${
              draggingSplit ? 'opacity-100 shadow-neon-sm' : 'opacity-80'
            }`}
          />
          <div
            className={`absolute rounded-full bg-primary/90 border border-white/40 ${
              isHorizontal ? 'w-[4px] h-8' : 'h-[4px] w-8'
            }`}
          />
        </div>

        {/* Pane 2 (Bottom in portrait / Right in landscape) */}
        <div
          data-testid="split-pane-2"
          className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden"
        >
          <div
            className={`px-2 ${
              isLandscape ? 'py-0.5' : 'py-1'
            } bg-surface-2/90 border-b border-border flex items-center justify-between gap-1 shrink-0`}
          >
            <select
              aria-label="Secondary split pane tool"
              value={secondaryTool ?? 'dice'}
              onChange={(e) => setSecondaryTool(e.target.value as ToolId)}
              className="neon-input rounded px-1.5 py-0.5 text-[11px] font-semibold max-w-[165px]"
            >
              {TOOLS.map((t) => (
                <option key={t.id} value={t.id}>
                  2: {t.shortName}
                </option>
              ))}
            </select>
            <button
              onClick={toggleSplit}
              className="p-1 rounded text-muted hover:text-danger"
              title="Close split screen"
              aria-label="Close split screen"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <ToolRenderer toolId={secondaryTool ?? 'dice'} compact />
          </div>
        </div>
      </div>
    );
  };

  if (isLandscape) {
    return (
      <div
        data-testid="app-shell"
        data-layout="landscape"
        className="h-full w-full cyber-bg flex flex-row overflow-hidden relative"
      >
        {/* Left Side Collapsible Pinned Tools Bar */}
        <PinnedDock landscapeMode />

        {/* Center Main Content Area */}
        <main className="flex-1 min-h-0 min-w-0 overflow-hidden">{renderMainArea()}</main>

        {/* Landscape Floating Quick-Search Popover (anchored beside Right Side Bar) */}
        {landscapeSearchOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/25"
              onClick={() => setLandscapeSearchOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-label="Quick tool search"
              className="fixed right-[52px] top-2 z-50 w-72 max-w-[calc(100vw-68px)] neon-card neon-card-active rounded-xl p-2 bg-surface/95 backdrop-blur-lg flex flex-col gap-1.5"
            >
              <div className="relative flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-primary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={homeSearchQuery}
                  onChange={(e) => setHomeSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setLandscapeSearchOpen(false);
                    } else if (e.key === 'Enter' && quickSearchMatches.length > 0) {
                      openTool(quickSearchMatches[0].id, 1);
                      setLandscapeSearchOpen(false);
                    }
                  }}
                  placeholder="Search 5e14 tools..."
                  aria-label="Search tools input"
                  className="w-full neon-input rounded-lg pl-8 pr-7 py-1.5 text-xs"
                />
                {homeSearchQuery && (
                  <button
                    onClick={() => setHomeSearchQuery('')}
                    className="absolute right-1.5 p-0.5 text-muted hover:text-text"
                    aria-label="Clear search"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-[58vh] overflow-y-auto space-y-1 pr-0.5">
                {quickSearchMatches.slice(0, 12).map((tool) => (
                  <div
                    key={tool.id}
                    className="flex items-center justify-between gap-1 rounded-lg bg-bg/70 border border-border/70 hover:border-primary px-2 py-1"
                  >
                    <button
                      onClick={() => {
                        openTool(tool.id, 1);
                        setLandscapeSearchOpen(false);
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <ToolIcon name={tool.icon} className="w-3.5 h-3.5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text truncate leading-tight">
                          {tool.shortName}
                        </div>
                        {!settings.hideToolDescriptions && (
                          <div className="text-[10px] text-muted truncate leading-tight">
                            {tool.subtitle}
                          </div>
                        )}
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        openTool(tool.id, 2);
                        setLandscapeSearchOpen(false);
                      }}
                      className="p-1 rounded text-muted hover:text-secondary shrink-0"
                      title={`Open ${tool.shortName} in Right Split Pane`}
                      aria-label={`Open ${tool.shortName} in split pane`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {quickSearchMatches.length === 0 && (
                  <div className="text-center py-3 text-[11px] text-muted">
                    No tools match "{homeSearchQuery}".
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Right Side Compact Landscape Icon Rail (Home, Search, Split, Timers, Keep Awake, +/- UI Scale, Settings) */}
        <aside
          aria-label="Landscape navigation rail"
          data-rail-side="right"
          className="shrink-0 w-[46px] h-full bg-surface/95 backdrop-blur-md border-l border-border flex flex-col items-center py-1.5 gap-1 overflow-y-auto z-30"
        >
          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              openTool('home');
            }}
            className={`w-[34px] h-[34px] rounded-lg border flex items-center justify-center transition shrink-0 ${
              activeTool === 'home' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Home Grid"
            aria-label="Home Grid"
          >
            <Home className="w-[16px] h-[16px]" />
          </button>

          <button
            onClick={() => setLandscapeSearchOpen((prev) => !prev)}
            className={`w-[34px] h-[34px] rounded-lg border flex items-center justify-center transition relative shrink-0 ${
              landscapeSearchOpen ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Search tools"
            aria-label="Search tools"
          >
            <Search className="w-[16px] h-[16px]" />
            {homeSearchQuery.trim().length > 0 && !landscapeSearchOpen && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary shadow-neon-sm" />
            )}
          </button>

          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              toggleSplit();
            }}
            className={`w-[34px] h-[34px] rounded-lg border flex items-center justify-center transition shrink-0 ${
              splitEnabled ? 'neon-pill-active' : 'neon-pill hover:border-secondary'
            }`}
            title="Toggle Left/Right Split-Screen"
            aria-label="Toggle Split-Screen"
          >
            <Columns2 className="w-[16px] h-[16px]" />
          </button>

          {runningTimersCount > 0 && (
            <button
              onClick={() => {
                setLandscapeSearchOpen(false);
                openTool('timers');
              }}
              className="w-[34px] h-[34px] rounded-lg bg-primary/20 border border-primary font-mono text-primary flex flex-col items-center justify-center animate-pulse relative shrink-0"
              style={{ fontSize: '9px' }}
              title="Running timers"
            >
              <Timer className="w-[13px] h-[13px]" />
              <span className="leading-none font-bold">{runningTimersCount}</span>
            </button>
          )}

          <div className="flex-1 min-h-[4px]" />

          {/* Keep Screen Awake Toggle */}
          <button
            onClick={toggleKeepScreenAwake}
            aria-label="Keep screen awake"
            aria-pressed={settings.keepScreenAwake}
            className={`w-[34px] h-[34px] rounded-lg border flex items-center justify-center transition shrink-0 ${
              settings.keepScreenAwake
                ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-neon-sm'
                : 'neon-pill text-muted hover:border-primary hover:text-text'
            }`}
            title={settings.keepScreenAwake ? 'Keep Screen Awake: ON' : 'Keep Screen Awake: OFF'}
          >
            <Sun className="w-[16px] h-[16px]" />
          </button>

          {/* UI Size Scale (+ / -) directly above Settings gear */}
          <div
            data-testid="ui-scale-controls"
            className="w-[34px] rounded-lg border border-border bg-bg/70 flex flex-col items-center overflow-hidden shrink-0"
          >
            <button
              onClick={increaseUiScale}
              disabled={!canIncreaseScale}
              aria-label="Increase UI size"
              title={`Increase UI size (${settings.toolScale}%)`}
              className="w-full h-[24px] flex items-center justify-center text-text hover:bg-primary/20 hover:text-primary disabled:opacity-30 transition"
            >
              <Plus className="w-[13px] h-[13px]" />
            </button>
            <div
              data-testid="rail-scale-readout"
              className="w-full text-center font-mono font-bold text-primary border-y border-border/60 py-[1px] leading-none select-none"
              style={{ fontSize: '8px' }}
            >
              {settings.toolScale}%
            </div>
            <button
              onClick={decreaseUiScale}
              disabled={!canDecreaseScale}
              aria-label="Decrease UI size"
              title={`Decrease UI size (${settings.toolScale}%)`}
              className="w-full h-[24px] flex items-center justify-center text-text hover:bg-primary/20 hover:text-primary disabled:opacity-30 transition"
            >
              <Minus className="w-[13px] h-[13px]" />
            </button>
          </div>

          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              handleSettingsToggle();
            }}
            className={`w-[34px] h-[34px] rounded-lg border flex items-center justify-center transition shrink-0 ${
              activeTool === 'settings' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-[16px] h-[16px]" />
          </button>
        </aside>

        {/* Persistent Alert Toast */}
        {toast && (
          <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 w-[88%] max-w-sm neon-card neon-card-active rounded-xl px-3 py-2 flex items-start justify-between gap-2 bg-surface/95 backdrop-blur-lg">
            <div className="min-w-0">
              <div className="text-xs font-bold text-primary truncate">{toast.title}</div>
              <div className="text-[11px] text-text/90">{toast.body}</div>
            </div>
            <button onClick={dismissToast} className="p-1 text-muted hover:text-text shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="app-shell"
      data-layout="portrait"
      className="h-full w-full cyber-bg flex flex-col overflow-hidden relative"
    >
      {/* Top Cyberpunk Header (Portrait Mode) */}
      <header className="shrink-0 h-[48px] px-2 bg-surface/95 backdrop-blur-md border-b border-border flex items-center justify-between gap-1.5 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => openTool('home')}
            className="flex items-center gap-2 min-w-0 group"
            title="Return to Home Grid"
          >
            <img
              src="./icon-192.png"
              alt="Mult-eClass"
              className="w-[28px] h-[28px] rounded-lg border border-primary/50 shadow-neon-sm shrink-0"
            />
            <div className="text-left min-w-0">
              <div
                className="font-extrabold tracking-wider leading-none truncate"
                style={{ fontSize: '13px' }}
              >
                <span className="text-primary">MULT</span>
                <span className="text-text">-e</span>
                <span className="text-secondary">CLASS</span>
              </div>
              {activeTool !== 'home' && (
                <div
                  className="text-muted truncate leading-tight mt-0.5"
                  style={{ fontSize: '10px' }}
                >
                  {activeTitle}
                </div>
              )}
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {runningTimersCount > 0 && (
            <button
              onClick={() => openTool('timers')}
              className="px-1.5 py-1 rounded-lg bg-primary/20 border border-primary font-mono text-primary flex items-center gap-1 animate-pulse"
              style={{ fontSize: '11px' }}
              title="Running timers"
            >
              <Timer className="w-[14px] h-[14px]" />
              {runningTimersCount}
            </button>
          )}
          <button
            onClick={toggleKeepScreenAwake}
            aria-label="Keep screen awake"
            aria-pressed={settings.keepScreenAwake}
            className={`p-1.5 rounded-lg border transition ${
              settings.keepScreenAwake
                ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-neon-sm'
                : 'neon-pill text-muted hover:border-primary hover:text-text'
            }`}
            title={settings.keepScreenAwake ? 'Keep Screen Awake: ON' : 'Keep Screen Awake: OFF'}
          >
            <Sun className="w-[15px] h-[15px]" />
          </button>
          <div
            data-testid="ui-scale-controls"
            className="flex items-center rounded-lg border border-border bg-bg/70 overflow-hidden"
          >
            <button
              onClick={decreaseUiScale}
              disabled={!canDecreaseScale}
              aria-label="Decrease UI size"
              title={`Decrease UI size (${settings.toolScale}%)`}
              className="p-1.5 text-text hover:bg-primary/20 hover:text-primary disabled:opacity-30 transition"
            >
              <Minus className="w-[13px] h-[13px]" />
            </button>
            <button
              onClick={increaseUiScale}
              disabled={!canIncreaseScale}
              aria-label="Increase UI size"
              title={`Increase UI size (${settings.toolScale}%)`}
              className="p-1.5 text-text hover:bg-primary/20 hover:text-primary disabled:opacity-30 border-l border-border/60 transition"
            >
              <Plus className="w-[13px] h-[13px]" />
            </button>
          </div>
          {activeTool !== 'home' && (
            <button
              onClick={() => openTool('home')}
              className="p-1.5 rounded-lg neon-pill hover:border-primary"
              title="Home Grid"
              aria-label="Home Grid"
            >
              <Home className="w-[15px] h-[15px]" />
            </button>
          )}
          <button
            onClick={toggleSplit}
            className={`p-1.5 rounded-lg border transition ${
              splitEnabled ? 'neon-pill-active' : 'neon-pill hover:border-secondary'
            }`}
            title="Toggle Split-Screen (2 Tools)"
            aria-label="Toggle Split-Screen"
          >
            <Columns2 className="w-[15px] h-[15px]" />
          </button>
          <button
            onClick={handleSettingsToggle}
            className={`p-1.5 rounded-lg border transition ${
              activeTool === 'settings' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-[15px] h-[15px]" />
          </button>
        </div>
      </header>

      {/* Top Banner Dock */}
      {dockPos === 'top' && <PinnedDock />}

      {/* Middle Area (Left Dock + Content + Right Dock) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {dockPos === 'left' && <PinnedDock />}
        <main className="flex-1 min-h-0 min-w-0 overflow-hidden">{renderMainArea()}</main>
        {dockPos === 'right' && <PinnedDock />}
      </div>

      {/* Bottom Bar Dock */}
      {dockPos === 'bottom' && <PinnedDock />}

      {/* Floating Side Boxes Dock */}
      {dockPos === 'floating' && <PinnedDock />}

      {/* Persistent Alert Toast (for Timers, Alarms & Combat actions) */}
      {toast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm neon-card neon-card-active rounded-xl px-3 py-2.5 flex items-start justify-between gap-2 bg-surface/95 backdrop-blur-lg">
          <div className="min-w-0">
            <div className="text-xs font-bold text-primary truncate">{toast.title}</div>
            <div className="text-[11px] text-text/90">{toast.body}</div>
          </div>
          <button onClick={dismissToast} className="p-1 text-muted hover:text-text shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
