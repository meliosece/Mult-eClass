import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  PenTool,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { DrawingData, NoteEntry } from '../types/app';
import { DrawingCanvas } from '../components/DrawingCanvas';

const FOLDERS = ['All', 'Campaign', 'NPCs', 'Locations', 'Combat', 'Teaching'];

const DEFAULT_DRAWING: DrawingData = {
  width: 1200,
  height: 900,
  strokes: [],
};

export const NotesTool: React.FC = () => {
  const { notes, saveNote, deleteNote } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<NoteEntry | null>(null);
  const [folderFilter, setFolderFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Hardware/browser Back steps back one modal/page level at a time
  useBackHandler(pendingDelete !== null, () => setPendingDelete(null));
  useBackHandler(showNewMenu && pendingDelete === null, () => setShowNewMenu(false));
  useBackHandler(selectedId !== null && pendingDelete === null && !showNewMenu, () =>
    setSelectedId(null)
  );

  const activeNote = notes.find((n) => n.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => folderFilter === 'All' || n.folder === folderFilter)
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort(
        (a, b) =>
          Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt
      );
  }, [notes, folderFilter, search]);

  const createNewNote = (
    variant: 'quick' | 'normal' | 'drawing' | 'session' | 'npc' = 'normal'
  ) => {
    const id = `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const defaultFolder = folderFilter === 'All' ? 'Campaign' : folderFilter;
    let base: NoteEntry;

    if (variant === 'quick') {
      base = {
        id,
        title: `Quick Note (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        folder: defaultFolder,
        tags: ['quick'],
        content: '',
        kind: 'quick',
        updatedAt: Date.now(),
      };
    } else if (variant === 'drawing') {
      base = {
        id,
        title: `Sketch (${new Date().toLocaleDateString()})`,
        folder: defaultFolder,
        tags: ['drawing'],
        content: '',
        kind: 'drawing',
        drawing: { ...DEFAULT_DRAWING, strokes: [] },
        updatedAt: Date.now(),
      };
    } else if (variant === 'session') {
      base = {
        id,
        title: `Session Log (${new Date().toLocaleDateString()})`,
        folder: 'Campaign',
        tags: ['session'],
        content:
          '## Recap\n- \n\n## Key Encounters\n- \n\n## Loot & XP\n- \n\n## Cliffhanger / Next Time\n- ',
        kind: 'normal',
        updatedAt: Date.now(),
      };
    } else if (variant === 'npc') {
      base = {
        id,
        title: 'New NPC Profile',
        folder: 'NPCs',
        tags: ['npc'],
        content:
          '**Lineage / Class:** \n**Location:** \n**Personality / Voice:** \n**Goal / Secret:** ',
        kind: 'normal',
        updatedAt: Date.now(),
      };
    } else {
      base = {
        id,
        title: 'Untitled Note',
        folder: defaultFolder,
        tags: [],
        content: '',
        kind: 'normal',
        updatedAt: Date.now(),
      };
    }

    saveNote(base);
    setShowNewMenu(false);
    setSelectedId(id);
  };

  const confirmDeleteNote = () => {
    if (!pendingDelete) return;
    const idToRemove = pendingDelete.id;
    deleteNote(idToRemove);
    setPendingDelete(null);
    if (selectedId === idToRemove) {
      setSelectedId(null);
    }
  };

  const renderDeleteConfirmModal = () =>
    pendingDelete && (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirm delete note"
        className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={() => setPendingDelete(null)}
      >
        <div
          className="w-full max-w-xs neon-card neon-card-active rounded-2xl p-4 bg-surface space-y-3"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-danger/15 border border-danger/50 flex items-center justify-center text-danger shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-text">Delete Note?</h3>
              <p className="text-xs text-muted mt-0.5 break-words">
                Permanently delete <strong className="text-text">"{pendingDelete.title}"</strong>? This cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteNote}
              className="px-3 py-1.5 rounded-lg bg-danger text-white text-xs font-bold hover:brightness-110 transition"
            >
              Delete Note
            </button>
          </div>
        </div>
      </div>
    );

  if (activeNote) {
    const kind = activeNote.kind ?? 'normal';

    if (kind === 'drawing') {
      const drawingData: DrawingData = activeNote.drawing ?? DEFAULT_DRAWING;
      return (
        <div className="h-full flex flex-col p-2.5 gap-2 overflow-hidden">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              onClick={() => setSelectedId(null)}
              className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Notes
            </button>
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => saveNote({ ...activeNote, title: e.target.value })}
              placeholder="Drawing Title..."
              className="flex-1 min-w-0 neon-input rounded-lg px-2.5 py-1 text-xs font-bold"
            />
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => saveNote({ ...activeNote, pinned: !activeNote.pinned })}
                className={`p-1.5 rounded-lg border ${
                  activeNote.pinned ? 'neon-pill-active' : 'neon-pill text-muted'
                }`}
                title="Pin drawing"
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPendingDelete(activeNote)}
                className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
                title="Delete note"
                aria-label="Delete note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <DrawingCanvas
            data={drawingData}
            onChange={(nextDrawing) => saveNote({ ...activeNote, drawing: nextDrawing })}
          />
          {renderDeleteConfirmModal()}
        </div>
      );
    }

    if (kind === 'quick') {
      return (
        <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSelectedId(null)}
                className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Notes
              </button>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-[10px] font-bold text-amber-300 flex items-center gap-1">
                <Zap className="w-3 h-3" /> Quick Note
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => saveNote({ ...activeNote, pinned: !activeNote.pinned })}
                className={`p-1.5 rounded-lg border ${
                  activeNote.pinned ? 'neon-pill-active' : 'neon-pill text-muted'
                }`}
                title="Pin note"
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPendingDelete(activeNote)}
                className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
                title="Delete note"
                aria-label="Delete note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => saveNote({ ...activeNote, title: e.target.value })}
            placeholder="Quick Note Title..."
            className="neon-input rounded-lg px-3 py-1.5 text-sm font-bold shrink-0"
          />

          <textarea
            autoFocus
            value={activeNote.content}
            onChange={(e) => saveNote({ ...activeNote, content: e.target.value })}
            placeholder="Jot down quick initiative reminders, loot, NPC names, or quotes..."
            className="flex-1 neon-input rounded-xl p-3 text-xs leading-relaxed font-mono resize-none"
          />
          {renderDeleteConfirmModal()}
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <button
            onClick={() => setSelectedId(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Notes
          </button>
          <div className="flex items-center gap-1.5">
            <select
              value={activeNote.folder}
              onChange={(e) => saveNote({ ...activeNote, folder: e.target.value })}
              className="neon-input rounded-lg px-2 py-1 text-xs"
            >
              {FOLDERS.filter((f) => f !== 'All').map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <button
              onClick={() => saveNote({ ...activeNote, pinned: !activeNote.pinned })}
              className={`p-1.5 rounded-lg border ${
                activeNote.pinned ? 'neon-pill-active' : 'neon-pill text-muted'
              }`}
              title="Pin note"
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPendingDelete(activeNote)}
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
              title="Delete note"
              aria-label="Delete note"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <input
          type="text"
          value={activeNote.title}
          onChange={(e) => saveNote({ ...activeNote, title: e.target.value })}
          placeholder="Note Title..."
          className="neon-input rounded-lg px-3 py-2 text-sm font-bold shrink-0"
        />

        <input
          type="text"
          value={activeNote.tags.join(', ')}
          onChange={(e) =>
            saveNote({
              ...activeNote,
              tags: e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          placeholder="Tags (comma separated, e.g. boss, waterdeep, quest)"
          className="neon-input rounded-lg px-3 py-1 text-[11px] font-mono shrink-0"
        />

        <textarea
          value={activeNote.content}
          onChange={(e) => saveNote({ ...activeNote, content: e.target.value })}
          placeholder="Write offline session notes, lore, house rules, or teaching points..."
          className="flex-1 neon-input rounded-xl p-3 text-xs leading-relaxed font-mono resize-none"
        />

        <div className="text-[10px] text-muted flex justify-between shrink-0">
          <span>Auto-saved locally offline</span>
          <span>{activeNote.content.length} chars</span>
        </div>
        {renderDeleteConfirmModal()}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden relative">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes or tags..."
            className="w-full neon-input rounded-lg pl-8 pr-2.5 py-1.5 text-xs"
          />
        </div>
        <button
          onClick={() => setShowNewMenu((s) => !s)}
          aria-label="New note"
          className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      {/* New Note Options Dialog (Quick Note, Normal Note, Drawing) */}
      {showNewMenu && (
        <div
          role="dialog"
          aria-label="New note options"
          className="neon-card neon-card-active rounded-xl p-2.5 space-y-2 shrink-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Create New Note
            </span>
            <button
              type="button"
              onClick={() => setShowNewMenu(false)}
              aria-label="Close new note options"
              className="p-0.5 text-muted hover:text-text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => createNewNote('quick')}
              className="p-2 rounded-lg bg-bg/75 border border-border hover:border-amber-400 text-left flex flex-col gap-1 transition"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <StickyNote className="w-3.5 h-3.5 shrink-0" />
                Quick Note
              </div>
              <span className="text-[10px] text-muted leading-tight">
                Instant scratchpad, straight to typing
              </span>
            </button>

            <button
              type="button"
              onClick={() => createNewNote('normal')}
              className="p-2 rounded-lg bg-bg/75 border border-border hover:border-primary text-left flex flex-col gap-1 transition"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                Normal Note
              </div>
              <span className="text-[10px] text-muted leading-tight">
                Folder, tags &amp; campaign formatting
              </span>
            </button>

            <button
              type="button"
              onClick={() => createNewNote('drawing')}
              className="p-2 rounded-lg bg-bg/75 border border-border hover:border-secondary text-left flex flex-col gap-1 transition"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-secondary">
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                Drawing
              </div>
              <span className="text-[10px] text-muted leading-tight">
                Freehand movable &amp; expandable canvas
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto pb-0.5 shrink-0">
        {FOLDERS.map((f) => (
          <button
            key={f}
            onClick={() => setFolderFilter(f)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 border ${
              folderFilter === f ? 'neon-pill-active' : 'neon-pill'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex gap-1.5 shrink-0">
        <button
          onClick={() => createNewNote('session')}
          className="flex-1 py-1 rounded-lg neon-pill text-[11px] text-muted hover:text-text"
        >
          + Session Log Template
        </button>
        <button
          onClick={() => createNewNote('npc')}
          className="flex-1 py-1 rounded-lg neon-pill text-[11px] text-muted hover:text-text"
        >
          + NPC Card Template
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
        {filtered.map((n) => {
          const kind = n.kind ?? 'normal';
          return (
            <div
              key={n.id}
              className="w-full neon-card rounded-xl p-2.5 flex items-start justify-between gap-2"
            >
              <button
                onClick={() => setSelectedId(n.id)}
                className="flex-1 min-w-0 text-left space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                    {kind === 'drawing' ? (
                      <PenTool className="w-3.5 h-3.5 text-secondary shrink-0" />
                    ) : kind === 'quick' ? (
                      <StickyNote className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                    <span className="truncate">{n.title}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {kind !== 'normal' && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                          kind === 'drawing'
                            ? 'bg-secondary/20 text-secondary'
                            : 'bg-amber-400/15 text-amber-300'
                        }`}
                      >
                        {kind}
                      </span>
                    )}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-2 text-secondary">
                      {n.folder}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-muted line-clamp-2">
                  {kind === 'drawing'
                    ? `Canvas ${n.drawing?.width ?? 1200}×${n.drawing?.height ?? 900} • ${
                        n.drawing?.strokes.length ?? 0
                      } strokes`
                    : n.content || 'Empty note'}
                </p>
                <div className="flex items-center justify-between text-[10px] text-muted/80 pt-0.5">
                  <span>{n.tags.map((t) => `#${t}`).join(' ')}</span>
                  <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPendingDelete(n)}
                className="p-1.5 rounded-lg text-muted/70 hover:text-danger hover:bg-danger/10 shrink-0 transition"
                title={`Delete ${n.title}`}
                aria-label={`Delete ${n.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {renderDeleteConfirmModal()}
    </div>
  );
};
