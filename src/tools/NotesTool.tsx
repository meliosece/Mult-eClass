import React, { useMemo, useState } from 'react';
import { FileText, Pin, Plus, Search, Trash2, ArrowLeft } from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { NoteEntry } from '../types/app';

const FOLDERS = ['All', 'Campaign', 'NPCs', 'Locations', 'Combat', 'Teaching'];

export const NotesTool: React.FC = () => {
  const { notes, saveNote, deleteNote } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useBackHandler(selectedId !== null, () => setSelectedId(null));
  const [folderFilter, setFolderFilter] = useState('All');
  const [search, setSearch] = useState('');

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
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);
  }, [notes, folderFilter, search]);

  const createNewNote = (template?: 'session' | 'npc') => {
    const id = `note-${Date.now().toString(36)}`;
    const base: NoteEntry =
      template === 'session'
        ? {
            id,
            title: `Session Log (${new Date().toLocaleDateString()})`,
            folder: 'Campaign',
            tags: ['session'],
            content: '## Recap\n- \n\n## Key Encounters\n- \n\n## Loot & XP\n- \n\n## Cliffhanger / Next Time\n- ',
            updatedAt: Date.now(),
          }
        : template === 'npc'
        ? {
            id,
            title: 'New NPC Profile',
            folder: 'NPCs',
            tags: ['npc'],
            content: '**Lineage / Class:** \n**Location:** \n**Personality / Voice:** \n**Goal / Secret:** ',
            updatedAt: Date.now(),
          }
        : {
            id,
            title: 'Untitled Note',
            folder: folderFilter === 'All' ? 'Campaign' : folderFilter,
            tags: [],
            content: '',
            updatedAt: Date.now(),
          };
    saveNote(base);
    setSelectedId(id);
  };

  if (activeNote) {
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
              onClick={() => {
                deleteNote(activeNote.id);
                setSelectedId(null);
              }}
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
              title="Delete note"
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
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden">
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
          onClick={() => createNewNote()}
          className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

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
        {filtered.map((n) => (
          <button
            key={n.id}
            onClick={() => setSelectedId(n.id)}
            className="w-full text-left neon-card rounded-xl p-2.5 space-y-1 block"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                {n.title}
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-2 text-secondary shrink-0">
                {n.folder}
              </span>
            </div>
            <p className="text-[11px] text-muted line-clamp-2">{n.content || 'Empty note'}</p>
            <div className="flex items-center justify-between text-[10px] text-muted/80 pt-0.5">
              <span>{n.tags.map((t) => `#${t}`).join(' ')}</span>
              <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
