import React from 'react';
import {
  ArrowLeftRight,
  Columns2,
  Home,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { TOOL_MAP, TOOLS } from '../state/toolRegistry';
import { ToolId } from '../types/app';
import { HomeGrid } from './HomeGrid';
import { SettingsView } from './SettingsView';
import { PinnedDock } from './PinnedDock';
import { ToolRenderer } from '../tools/ToolRenderer';

export const AppShell: React.FC = () => {
  const {
    activeTool,
    secondaryTool,
    splitEnabled,
    openTool,
    toggleSplit,
    setSecondaryTool,
    swapSplitPanes,
    settings,
    runningTimersCount,
    toast,
    dismissToast,
  } = useApp();

  const dockPos = settings.dockPosition;
  const activeTitle =
    activeTool === 'home'
      ? 'Mult-eClass'
      : activeTool === 'settings'
      ? 'Settings'
      : TOOL_MAP[activeTool]?.name ?? 'Tool';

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

    const isHorizontal = settings.splitDirection === 'horizontal';
    return (
      <div className={`h-full w-full flex ${isHorizontal ? 'flex-row' : 'flex-col'} overflow-hidden`}>
        {/* Pane 1 */}
        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
          <div className="px-2 py-1 bg-surface-2/90 border-b border-border flex items-center justify-between gap-1 shrink-0">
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
            isHorizontal ? 'w-[2px] h-full' : 'h-[2px] w-full'
          } bg-gradient-to-r from-primary via-secondary to-primary shrink-0 opacity-80`}
        />

        {/* Pane 2 */}
        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
          <div className="px-2 py-1 bg-surface-2/90 border-b border-border flex items-center justify-between gap-1 shrink-0">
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

  return (
    <div className="h-full w-full cyber-bg flex flex-col overflow-hidden relative">
      {/* Top Cyberpunk Header */}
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
            onClick={() => openTool(activeTool === 'settings' ? 'home' : 'settings')}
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
