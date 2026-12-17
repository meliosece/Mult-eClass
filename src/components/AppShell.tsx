import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Columns2,
  Home,
  Search,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { TOOL_MAP, TOOLS } from '../state/toolRegistry';
import { ToolId } from '../types/app';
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
    runningTimersCount,
    toast,
    dismissToast,
  } = useApp();

  const [landscapeSearchOpen, setLandscapeSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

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
    return settings.toolOrder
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
  }, [settings.toolOrder, settings.hiddenTools, homeSearchQuery]);

  const handleSettingsToggle = () => {
    if (activeTool === 'settings') {
      if (!goBack()) {
        openTool('home');
      }
    } else {
      openTool('settings');
    }
  };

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
    return (
      <div
        data-testid="split-container"
        data-split-orientation={isHorizontal ? 'horizontal' : 'vertical'}
        className={`h-full w-full flex ${isHorizontal ? 'flex-row' : 'flex-col'} overflow-hidden`}
      >
        {/* Pane 1 (Top in portrait / Left in landscape) */}
        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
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

        {/* Neon Split Divider */}
        <div
          className={`${
            isHorizontal
              ? 'w-[2px] h-full bg-gradient-to-b'
              : 'h-[2px] w-full bg-gradient-to-r'
          } from-primary via-secondary to-primary shrink-0 opacity-80`}
        />

        {/* Pane 2 (Bottom in portrait / Right in landscape) */}
        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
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
        {/* Left Compact Landscape Icon Rail (Home, Search, Split, Timers, Settings — icons only, no bars) */}
        <aside
          aria-label="Landscape navigation rail"
          className="shrink-0 w-[46px] h-full bg-surface/95 backdrop-blur-md border-r border-border flex flex-col items-center py-1.5 gap-1.5 z-30"
        >
          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              openTool('home');
            }}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition shrink-0 ${
              activeTool === 'home' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Home Grid"
            aria-label="Home Grid"
          >
            <Home className="w-4 h-4" />
          </button>

          <button
            onClick={() => setLandscapeSearchOpen((prev) => !prev)}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition relative shrink-0 ${
              landscapeSearchOpen ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Search tools"
            aria-label="Search tools"
          >
            <Search className="w-4 h-4" />
            {homeSearchQuery.trim().length > 0 && !landscapeSearchOpen && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary shadow-neon-sm" />
            )}
          </button>

          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              toggleSplit();
            }}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition shrink-0 ${
              splitEnabled ? 'neon-pill-active' : 'neon-pill hover:border-secondary'
            }`}
            title="Toggle Left/Right Split-Screen"
            aria-label="Toggle Split-Screen"
          >
            <Columns2 className="w-4 h-4" />
          </button>

          {runningTimersCount > 0 && (
            <button
              onClick={() => {
                setLandscapeSearchOpen(false);
                openTool('timers');
              }}
              className="w-9 h-9 rounded-lg bg-primary/20 border border-primary text-[10px] font-mono text-primary flex flex-col items-center justify-center animate-pulse relative shrink-0"
              title="Running timers"
            >
              <Timer className="w-3.5 h-3.5" />
              <span className="leading-none font-bold">{runningTimersCount}</span>
            </button>
          )}

          <div className="flex-1" />

          <button
            onClick={() => {
              setLandscapeSearchOpen(false);
              handleSettingsToggle();
            }}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition shrink-0 ${
              activeTool === 'settings' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </aside>

        {/* Landscape Floating Quick-Search Popover */}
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
              className="fixed left-[52px] top-2 z-50 w-72 max-w-[calc(100vw-68px)] neon-card neon-card-active rounded-xl p-2 bg-surface/95 backdrop-blur-lg flex flex-col gap-1.5"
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

        {/* Center Main Content Area */}
        <main className="flex-1 min-h-0 min-w-0 overflow-hidden">{renderMainArea()}</main>

        {/* Right Side Collapsible Pinned Tools Bar */}
        <PinnedDock landscapeMode />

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
      <header className="shrink-0 h-12 px-2.5 bg-surface/95 backdrop-blur-md border-b border-border flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => openTool('home')}
            className="flex items-center gap-2 min-w-0 group"
            title="Return to Home Grid"
          >
            <img
              src="./icon-192.png"
              alt="Mult-eClass"
              className="w-7 h-7 rounded-lg border border-primary/50 shadow-neon-sm shrink-0"
            />
            <div className="text-left min-w-0">
              <div className="text-sm font-extrabold tracking-wider leading-none truncate">
                <span className="text-primary">MULT</span>
                <span className="text-text">-e</span>
                <span className="text-secondary">CLASS</span>
              </div>
              {activeTool !== 'home' && (
                <div className="text-[10px] text-muted truncate leading-tight mt-0.5">
                  {activeTitle}
                </div>
              )}
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {runningTimersCount > 0 && (
            <button
              onClick={() => openTool('timers')}
              className="px-2 py-1 rounded-lg bg-primary/20 border border-primary text-[11px] font-mono text-primary flex items-center gap-1 animate-pulse"
              title="Running timers"
            >
              <Timer className="w-3.5 h-3.5" />
              {runningTimersCount}
            </button>
          )}
          {activeTool !== 'home' && (
            <button
              onClick={() => openTool('home')}
              className="p-1.5 rounded-lg neon-pill hover:border-primary"
              title="Home Grid"
              aria-label="Home Grid"
            >
              <Home className="w-4 h-4" />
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
            <Columns2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleSettingsToggle}
            className={`p-1.5 rounded-lg border transition ${
              activeTool === 'settings' ? 'neon-pill-active' : 'neon-pill hover:border-primary'
            }`}
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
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
