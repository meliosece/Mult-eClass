import React, { useState } from 'react';
import { Columns2, Home, Pin, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { TOOL_MAP } from '../state/toolRegistry';
import { ToolIcon } from './ToolIcon';
import { ToolId } from '../types/app';

interface PinnedDockProps {
  landscapeMode?: boolean;
}

export const PinnedDock: React.FC<PinnedDockProps> = ({ landscapeMode = false }) => {
  const {
    settings,
    updateSettings,
    activeTool,
    secondaryTool,
    splitEnabled,
    openTool,
    runningTimersCount,
  } = useApp();
  const [floatingCollapsed, setFloatingCollapsed] = useState(false);

  const pos = settings.dockPosition;
  if (pos === 'hidden' || settings.pinnedTools.length === 0) return null;

  const handleClick = (id: ToolId) => {
    openTool(id, 1);
  };

  const handleSplitOpen = (e: React.MouseEvent, id: ToolId) => {
    e.stopPropagation();
    openTool(id, 2);
  };

  // Landscape Mode: compact collapsible side bar on the left edge
  if (landscapeMode) {
    const collapsed = settings.landscapeDockCollapsed;
    const toggleCollapsed = () =>
      updateSettings({ landscapeDockCollapsed: !settings.landscapeDockCollapsed });

    if (collapsed) {
      return (
        <nav
          aria-label="Pinned tools dock"
          data-dock-mode="landscape-collapsed"
          className="shrink-0 h-full w-[22px] bg-surface/90 backdrop-blur-md border-r border-border flex flex-col items-center justify-center z-30"
        >
          <button
            onClick={toggleCollapsed}
            aria-label="Expand pinned tools"
            title="Expand pinned tools"
            className="w-full h-full flex flex-col items-center justify-center gap-1 text-primary hover:bg-primary/10 transition relative"
          >
            <ChevronRight className="w-[14px] h-[14px]" />
            <Pin className="w-[10px] h-[10px] text-muted" />
            {runningTimersCount > 0 && settings.pinnedTools.includes('timers') && (
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            )}
          </button>
        </nav>
      );
    }

    return (
      <nav
        aria-label="Pinned tools dock"
        data-dock-mode="landscape-expanded"
        className="shrink-0 h-full w-[50px] bg-surface/95 backdrop-blur-md border-r border-border py-1 px-1 flex flex-col items-center gap-1 overflow-y-auto z-30"
      >
        <button
          onClick={toggleCollapsed}
          aria-label="Collapse pinned tools"
          title="Collapse pinned tools"
          className="w-full py-1 rounded-md bg-surface-2/80 border border-border hover:border-primary flex items-center justify-center gap-0.5 text-primary shrink-0 transition"
        >
          <ChevronLeft className="w-[12px] h-[12px]" />
          <Pin className="w-[10px] h-[10px]" />
        </button>

        {settings.pinnedTools.map((id) => {
          const meta = TOOL_MAP[id];
          if (!meta) return null;
          const isPrimary = activeTool === id;
          const isSecondary = splitEnabled && secondaryTool === id;
          return (
            <button
              key={id}
              onClick={() => handleClick(id)}
              className={`relative w-[40px] py-1 rounded-lg border flex flex-col items-center justify-center transition shrink-0 ${
                isPrimary
                  ? 'neon-pill-active'
                  : isSecondary
                  ? 'bg-secondary/25 border-secondary text-text'
                  : 'bg-surface-2/80 border-border text-text hover:border-primary'
              }`}
              title={meta.name}
            >
              <ToolIcon name={meta.icon} className="w-[14px] h-[14px] shrink-0" />
              <span
                className="font-medium leading-tight mt-0.5 truncate max-w-[38px]"
                style={{ fontSize: '8px' }}
              >
                {meta.shortName}
              </span>
              {id === 'timers' && runningTimersCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-[14px] h-[14px] rounded-full bg-success font-bold text-black flex items-center justify-center"
                  style={{ fontSize: '8px' }}
                >
                  {runningTimersCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  const isVertical = pos === 'left' || pos === 'right';
  const isFloating = pos === 'floating';

  if (isFloating) {
    return (
      <div className="fixed right-1.5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-1.5 pointer-events-auto">
        <button
          onClick={() => setFloatingCollapsed((c) => !c)}
          aria-label="Toggle floating dock"
          className="w-7 h-7 rounded-lg neon-card flex items-center justify-center text-primary"
          title="Toggle Quick Tools"
        >
          {floatingCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        {!floatingCollapsed && (
          <div className="flex flex-col gap-1.5 p-1 rounded-xl bg-bg/90 backdrop-blur-md border border-border shadow-neon-sm max-h-[66vh] overflow-y-auto">
            <button
              onClick={() => openTool('home')}
              className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center text-[9px] font-semibold border transition ${
                activeTool === 'home' ? 'neon-pill-active' : 'bg-surface border-border text-muted hover:text-text'
              }`}
              title="Home"
            >
              <Home className="w-4 h-4" />
            </button>
            {settings.pinnedTools.map((id) => {
              const meta = TOOL_MAP[id];
              if (!meta) return null;
              const isActive = activeTool === id || (splitEnabled && secondaryTool === id);
              return (
                <div key={id} className="relative group">
                  <button
                    onClick={() => handleClick(id)}
                    className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center border transition relative ${
                      isActive
                        ? 'neon-pill-active'
                        : 'bg-surface border-border text-text hover:border-primary'
                    }`}
                    title={`${meta.name} (Click to open)`}
                  >
                    <ToolIcon name={meta.icon} className="w-4 h-4" />
                    <span className="text-[8px] leading-none mt-0.5 truncate max-w-[36px]">
                      {meta.shortName}
                    </span>
                    {id === 'timers' && runningTimersCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-success text-[8px] font-bold text-black flex items-center justify-center">
                        {runningTimersCount}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <nav
      aria-label="Pinned tools dock"
      className={`shrink-0 bg-surface/95 backdrop-blur-md border-border z-30 ${
        pos === 'bottom'
          ? 'border-t px-1.5 py-1.5 flex items-center gap-1 overflow-x-auto'
          : pos === 'top'
          ? 'border-b px-1.5 py-1 flex items-center gap-1 overflow-x-auto'
          : pos === 'left'
          ? 'border-r w-14 py-2 px-1 flex flex-col items-center gap-1.5 overflow-y-auto'
          : 'border-l w-14 py-2 px-1 flex flex-col items-center gap-1.5 overflow-y-auto'
      }`}
    >
      <div className="flex items-center justify-center text-muted/70 px-1 shrink-0" title="Pinned Tools">
        <Pin className="w-3 h-3 text-primary" />
      </div>
      {settings.pinnedTools.map((id) => {
        const meta = TOOL_MAP[id];
        if (!meta) return null;
        const isPrimary = activeTool === id;
        const isSecondary = splitEnabled && secondaryTool === id;
        return (
          <div
            key={id}
            className={`relative shrink-0 flex items-center ${isVertical ? 'w-full flex-col' : ''}`}
          >
            <button
              onClick={() => handleClick(id)}
              className={`relative flex items-center justify-center gap-1 rounded-lg border transition ${
                isVertical ? 'w-11 py-1.5 flex-col' : 'px-2.5 py-1.5'
              } ${
                isPrimary
                  ? 'neon-pill-active'
                  : isSecondary
                  ? 'bg-secondary/25 border-secondary text-text'
                  : 'bg-surface-2/80 border-border text-text hover:border-primary'
              }`}
              title={meta.name}
            >
              <ToolIcon name={meta.icon} className="w-3.5 h-3.5 shrink-0" />
              <span className={`${isVertical ? 'text-[8px] max-w-[42px]' : 'text-[11px]'} font-medium truncate`}>
                {meta.shortName}
              </span>
              {id === 'timers' && runningTimersCount > 0 && (
                <span className="ml-0.5 px-1 rounded-full bg-success text-[9px] font-bold text-black leading-tight">
                  {runningTimersCount}
                </span>
              )}
            </button>
            {!isVertical && activeTool !== 'home' && activeTool !== 'settings' && activeTool !== id && (
              <button
                onClick={(e) => handleSplitOpen(e, id)}
                title={`Open ${meta.shortName} in Split Pane 2`}
                className="ml-0.5 p-1 rounded text-muted hover:text-secondary hover:bg-surface-2"
              >
                <Columns2 className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}
    </nav>
  );
};
