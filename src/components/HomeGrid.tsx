import React, { useMemo } from 'react';
import { Bell, Columns2, Pin, Search, Settings, Swords, Timer, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { TOOL_MAP } from '../state/toolRegistry';
import { ToolIcon } from './ToolIcon';
import { ToolId } from '../types/app';
import { APP_VERSION_TAG } from '../version';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HomeGrid: React.FC = () => {
  const {
    settings,
    isLandscape,
    homeSearchQuery,
    setHomeSearchQuery,
    openTool,
    togglePinTool,
    timers,
    alarms,
    combatants,
    round,
  } = useApp();

  const visibleTools = useMemo(() => {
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

  const activeTimers = timers.filter((t) => t.running);
  const nextAlarm = alarms.find((a) => a.enabled);
  const hideDesc = settings.hideToolDescriptions;
  const scale = settings.toolScale;

  const openSplitQuick = (e: React.MouseEvent, id: ToolId) => {
    e.stopPropagation();
    openTool(id, 2);
  };

  // Compute dense, short grid column layout — extra compact in landscape & scales with toolScale
  const gridColsClass = isLandscape
    ? scale <= 85
      ? 'grid-cols-6 lg:grid-cols-7'
      : scale <= 100
      ? 'grid-cols-5 sm:grid-cols-6'
      : 'grid-cols-4 sm:grid-cols-5'
    : settings.gridColumns === 4
    ? 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6'
    : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6';

  const gridGapClass = isLandscape ? 'gap-1.5' : 'gap-2';

  return (
    <div
      className={`h-full overflow-y-auto flex flex-col ${
        isLandscape ? 'px-2 pt-1.5 pb-2 gap-1.5' : 'px-3 pt-2.5 pb-4 gap-2.5'
      }`}
    >
      {/* Live Status Strip */}
      {(activeTimers.length > 0 || nextAlarm || combatants.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {activeTimers.slice(0, 2).map((t) => (
            <button
              key={t.id}
              onClick={() => openTool('timers')}
              className={`flex items-center gap-1.5 px-2.5 ${
                isLandscape ? 'py-0.5 text-[11px]' : 'py-1 text-xs'
              } rounded-full bg-primary/15 border border-primary/50 font-mono text-text shadow-neon-sm`}
            >
              <Timer className="w-3.5 h-3.5 text-primary animate-pulse" />
              <span className="truncate max-w-[100px]">{t.label}</span>
              <span className="font-bold text-primary">{formatClock(t.remainingSec)}</span>
            </button>
          ))}
          {nextAlarm && (
            <button
              onClick={() => openTool('alarms')}
              className={`flex items-center gap-1.5 px-2.5 ${
                isLandscape ? 'py-0.5 text-[11px]' : 'py-1 text-xs'
              } rounded-full bg-secondary/15 border border-secondary/50 text-text`}
            >
              <Bell className="w-3.5 h-3.5 text-secondary" />
              <span className="font-mono font-bold">{nextAlarm.time24}</span>
              <span className="truncate max-w-[90px] text-muted">{nextAlarm.label}</span>
            </button>
          )}
          {combatants.length > 0 && (
            <button
              onClick={() => openTool('initiative')}
              className={`flex items-center gap-1.5 px-2.5 ${
                isLandscape ? 'py-0.5 text-[11px]' : 'py-1 text-xs'
              } rounded-full bg-surface-2 border border-border text-text`}
            >
              <Swords className="w-3.5 h-3.5 text-accent" />
              <span>
                Rd {round} • {combatants.length} active
              </span>
            </button>
          )}
        </div>
      )}

      {/* Portrait Search + Customize Bar (hidden in landscape — icons live on the side rail) */}
      {!isLandscape && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={homeSearchQuery}
              onChange={(e) => setHomeSearchQuery(e.target.value)}
              placeholder="Filter 5e14 tools (spells, shop, dice, bestiary...)"
              className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <button
            onClick={() => openTool('settings')}
            className="px-2.5 py-1.5 rounded-lg neon-card text-xs text-muted hover:text-text flex items-center gap-1 shrink-0"
            title="Reorder tools, themes & dock"
          >
            <Settings className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">Customize</span>
          </button>
        </div>
      )}

      {/* Active filter chip in Landscape when user filtered via side Search icon */}
      {isLandscape && homeSearchQuery.trim().length > 0 && (
        <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded-lg bg-primary/15 border border-primary/40 text-[11px]">
          <span className="truncate text-text">
            Filter: <strong className="text-primary">"{homeSearchQuery}"</strong> ({visibleTools.length})
          </span>
          <button
            onClick={() => setHomeSearchQuery('')}
            className="p-0.5 rounded text-muted hover:text-text flex items-center gap-0.5"
            aria-label="Clear tool filter"
          >
            <X className="w-3 h-3" /> Clear
          </button>
        </div>
      )}

      {/* Compact Tool Grid (18 tools — automatically smaller & shorter in landscape) */}
      <div
        data-testid="home-tool-grid"
        data-landscape-grid={isLandscape ? 'true' : 'false'}
        className={`grid ${gridGapClass} ${gridColsClass}`}
      >
        {visibleTools.map((tool) => {
          const isPinned = settings.pinnedTools.includes(tool.id);

          // Ultra-compact horizontal pill-card when in Landscape AND descriptions are hidden
          if (isLandscape && hideDesc) {
            return (
              <div
                key={tool.id}
                onClick={() => openTool(tool.id, 1)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openTool(tool.id, 1);
                }}
                data-testid={`tool-card-${tool.id}`}
                className="neon-card rounded-lg px-2 py-1.5 min-h-[2.4rem] flex items-center justify-between gap-1.5 cursor-pointer relative group select-none active:scale-[0.98]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shrink-0">
                    <ToolIcon name={tool.icon} className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-[0.7rem] font-bold tracking-wide text-text leading-tight truncate">
                    {tool.shortName}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePinTool(tool.id);
                  }}
                  title={isPinned ? 'Unpin from dock' : 'Pin to dock'}
                  className={`p-0.5 rounded transition shrink-0 ${
                    isPinned
                      ? 'text-primary bg-primary/15'
                      : 'text-muted/50 opacity-70 hover:opacity-100 hover:text-text'
                  }`}
                >
                  <Pin className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={tool.id}
              onClick={() => openTool(tool.id, 1)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openTool(tool.id, 1);
              }}
              data-testid={`tool-card-${tool.id}`}
              className={`neon-card flex flex-col justify-between cursor-pointer relative group select-none active:scale-[0.98] ${
                isLandscape
                  ? 'rounded-lg px-2 py-1.5 min-h-[3.3rem]'
                  : hideDesc
                  ? 'rounded-xl p-2 min-h-[3.7rem]'
                  : 'rounded-xl p-2.5 min-h-[5.1rem]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div
                  className={`${
                    isLandscape ? 'w-6 h-6 rounded-md' : 'w-7 h-7 rounded-lg'
                  } bg-primary/15 border border-primary/40 flex items-center justify-center text-primary shrink-0`}
                >
                  <ToolIcon name={tool.icon} className={isLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePinTool(tool.id);
                    }}
                    title={isPinned ? 'Unpin from dock' : 'Pin to dock'}
                    className={`p-1 rounded transition ${
                      isPinned
                        ? 'text-primary bg-primary/15'
                        : 'text-muted/50 opacity-70 hover:opacity-100 hover:text-text'
                    }`}
                  >
                    <Pin className={isLandscape ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
                  </button>
                  <button
                    onClick={(e) => openSplitQuick(e, tool.id)}
                    title="Open in Split Pane 2"
                    className="p-1 rounded text-muted/50 opacity-70 hover:opacity-100 hover:text-secondary hidden sm:inline-flex"
                  >
                    <Columns2 className={isLandscape ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
                  </button>
                </div>
              </div>

              <div className={isLandscape ? 'mt-1' : 'mt-1.5'}>
                <div
                  className={`${
                    isLandscape ? 'text-[0.7rem]' : 'text-xs'
                  } font-bold tracking-wide text-text leading-tight truncate`}
                >
                  {tool.shortName}
                </div>
                {!hideDesc && (
                  <div
                    data-testid={`tool-desc-${tool.id}`}
                    className={`${
                      isLandscape ? 'text-[0.58rem]' : 'text-[0.65rem]'
                    } text-muted leading-tight truncate mt-0.5`}
                  >
                    {tool.subtitle}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {visibleTools.length === 0 && (
        <div className="text-center py-8 text-xs text-muted">
          No tools match "{homeSearchQuery}". Check Settings if tools were hidden.
        </div>
      )}

      {/* Subtle Offline Footer Badge */}
      <div
        className={`mt-auto flex items-center justify-between text-muted/80 border-t border-border/40 ${
          isLandscape ? 'pt-1 text-[9px]' : 'pt-2 text-[10px]'
        }`}
      >
        <span>5e14 Offline Compendium &amp; DM Suite • {APP_VERSION_TAG}</span>
        <span className="font-mono text-success">● AIR-GAPPED OFFLINE</span>
      </div>
    </div>
  );
};
