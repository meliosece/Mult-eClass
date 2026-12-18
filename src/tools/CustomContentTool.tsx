import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Boxes,
  FileText,
  Gem,
  PenTool,
  Plus,
  PlusCircle,
  QrCode,
  Search,
  Skull,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { CustomObject, CustomObjectType } from '../types/app';
import { CUSTOM_OBJECT_SCHEMAS, CUSTOM_OBJECT_TYPES } from '../services/qrCodec';

const TYPE_ICONS: Record<CustomObjectType, React.ComponentType<{ className?: string }>> = {
  item: Gem,
  creature: Skull,
  spell: Sparkles,
  feature: Award,
  ability: Zap,
  note: FileText,
};

export const CustomContentTool: React.FC = () => {
  const {
    customObjects,
    saveCustomObject,
    deleteCustomObject,
    sendObjectToQrGenerator,
    addCombatant,
    showToast,
  } = useApp();

  // null = sub-selector landing grid; 'all' or specific CustomObjectType = category view
  const [activeCategory, setActiveCategory] = useState<CustomObjectType | 'all' | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    id?: string;
    type: CustomObjectType;
    name: string;
    fields: Record<string, string>;
    description: string;
    tagsText: string;
    createdAt?: number;
  } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomObject | null>(null);
  const [search, setSearch] = useState('');

  useBackHandler(pendingDelete !== null, () => setPendingDelete(null));
  useBackHandler(editing !== null && pendingDelete === null, () => setEditing(null));
  useBackHandler(selectedId !== null && editing === null && pendingDelete === null, () =>
    setSelectedId(null)
  );
  useBackHandler(
    activeCategory !== null && selectedId === null && editing === null && pendingDelete === null,
    () => setActiveCategory(null)
  );

  const countsByType = useMemo(() => {
    const counts: Record<CustomObjectType, number> = {
      item: 0,
      creature: 0,
      spell: 0,
      feature: 0,
      ability: 0,
      note: 0,
    };
    for (const o of customObjects) {
      if (counts[o.type] !== undefined) counts[o.type]++;
    }
    return counts;
  }, [customObjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customObjects.filter((o) => {
      if (activeCategory && activeCategory !== 'all' && o.type !== activeCategory) return false;
      if (
        q &&
        !o.name.toLowerCase().includes(q) &&
        !o.description.toLowerCase().includes(q) &&
        !Object.values(o.fields).some((v) => v.toLowerCase().includes(q)) &&
        !o.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [customObjects, activeCategory, search]);

  const selectedObj = customObjects.find((o) => o.id === selectedId) ?? null;

  const startCreate = (type: CustomObjectType) => {
    setEditing({
      type,
      name: '',
      fields: {},
      description: '',
      tagsText: '',
    });
  };

  const startEdit = (obj: CustomObject) => {
    setEditing({
      id: obj.id,
      type: obj.type,
      name: obj.name,
      fields: { ...obj.fields },
      description: obj.description,
      tagsText: obj.tags.join(', '),
      createdAt: obj.createdAt,
    });
  };

  const commitSave = (alsoSendToQr = false) => {
    if (!editing) return;
    const schema = CUSTOM_OBJECT_SCHEMAS[editing.type];
    const tags = editing.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const saved = saveCustomObject({
      id: editing.id,
      type: editing.type,
      name: editing.name.trim() || `Custom ${schema.label}`,
      description: editing.description,
      fields: editing.fields,
      tags,
      createdAt: editing.createdAt,
      source: 'created',
    });
    setEditing(null);
    if (alsoSendToQr) {
      sendObjectToQrGenerator(saved);
      showToast('Loaded in QR Generator', `"${saved.name}" ready to turn into a QR code.`);
    } else {
      setActiveCategory(saved.type);
      setSelectedId(saved.id);
      showToast('Custom Object Saved', `"${saved.name}" saved in ${schema.pluralLabel}.`);
    }
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    deleteCustomObject(id);
    setPendingDelete(null);
    if (selectedId === id) setSelectedId(null);
  };

  const handleSendCreatureToInitiative = (obj: CustomObject) => {
    const hp = Math.max(1, parseInt(obj.fields.hp ?? '20', 10) || 20);
    const ac = Math.max(1, parseInt(obj.fields.ac ?? '12', 10) || 12);
    const roll = Math.floor(Math.random() * 20) + 1;
    addCombatant({
      name: obj.name,
      initiative: roll,
      dexMod: 0,
      maxHp: hp,
      currentHp: hp,
      tempHp: 0,
      totalDamageTaken: 0,
      ac,
      conditions: [],
      isPlayer: false,
      notes: `CR ${obj.fields.cr ?? '?'} • Custom Creature`,
    });
    showToast('Added to Initiative', `${obj.name} (Init ${roll}, HP ${hp}, AC ${ac})`);
  };

  const renderDeleteModal = () =>
    pendingDelete && (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirm delete custom object"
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
              <h3 className="text-sm font-bold text-text">Delete Custom Object?</h3>
              <p className="text-xs text-muted mt-0.5 break-words">
                Permanently delete <strong className="text-text">"{pendingDelete.name}"</strong>?
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="px-3 py-1.5 rounded-lg bg-danger text-white text-xs font-bold"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );

  // 1. CREATE / EDIT FORM VIEW
  if (editing) {
    const schema = CUSTOM_OBJECT_SCHEMAS[editing.type];
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <span className="text-xs font-bold text-primary">
            {editing.id ? `Edit ${schema.label}` : `Create ${schema.label}`}
          </span>
        </div>

        <div className="neon-card rounded-xl p-3 space-y-2.5">
          {!editing.id && (
            <div className="flex flex-wrap gap-1">
              {CUSTOM_OBJECT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setEditing((prev) => (prev ? { ...prev, type: t, fields: {} } : prev))}
                  className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${
                    editing.type === t ? 'neon-pill-active' : 'neon-pill text-muted'
                  }`}
                >
                  {CUSTOM_OBJECT_SCHEMAS[t].label}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="text-[10px] text-muted font-semibold">Name *</label>
            <input
              type="text"
              aria-label="Custom object name"
              value={editing.name}
              onChange={(e) => setEditing((prev) => (prev ? { ...prev, name: e.target.value } : prev))}
              placeholder={`Enter ${schema.label.toLowerCase()} name...`}
              className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs font-bold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {schema.fields.map((f) => (
              <div key={f.key}>
                <label className="text-[10px] text-muted font-semibold">{f.label}</label>
                {f.options ? (
                  <select
                    aria-label={f.label}
                    value={editing.fields[f.key] ?? ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? { ...prev, fields: { ...prev.fields, [f.key]: e.target.value } }
                          : prev
                      )
                    }
                    className="w-full neon-input rounded-lg px-2 py-1.5 text-xs"
                  >
                    <option value="">Select {f.label}...</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    aria-label={f.label}
                    value={editing.fields[f.key] ?? ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? { ...prev, fields: { ...prev.fields, [f.key]: e.target.value } }
                          : prev
                      )
                    }
                    placeholder={f.placeholder}
                    className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="text-[10px] text-muted font-semibold">Description</label>
            <textarea
              rows={4}
              aria-label="Custom object description"
              value={editing.description}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, description: e.target.value } : prev))
              }
              placeholder="Write mechanics, lore, actions, or notes..."
              className="w-full neon-input rounded-lg p-2 text-xs"
            />
          </div>

          <div>
            <label className="text-[10px] text-muted font-semibold">Tags (comma separated)</label>
            <input
              type="text"
              aria-label="Custom object tags"
              value={editing.tagsText}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, tagsText: e.target.value } : prev))
              }
              placeholder="homebrew, party, loot"
              className="w-full neon-input rounded-lg px-2.5 py-1 text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => commitSave(false)}
              className="flex-1 py-2 rounded-lg neon-btn text-xs font-bold"
            >
              Save {schema.label}
            </button>
            <button
              type="button"
              onClick={() => commitSave(true)}
              className="flex-1 py-2 rounded-lg neon-pill text-xs font-bold text-secondary hover:border-secondary flex items-center justify-center gap-1"
            >
              <QrCode className="w-3.5 h-3.5" /> Save &amp; Make QR
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. OBJECT DETAIL VIEW
  if (selectedObj) {
    const schema = CUSTOM_OBJECT_SCHEMAS[selectedObj.type];
    const TypeIcon = TYPE_ICONS[selectedObj.type];
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {schema.pluralLabel}
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => sendObjectToQrGenerator(selectedObj)}
              className="px-2.5 py-1 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
            >
              <QrCode className="w-3.5 h-3.5" /> Send to QR Generator
            </button>
            {selectedObj.type === 'creature' && (
              <button
                type="button"
                onClick={() => handleSendCreatureToInitiative(selectedObj)}
                className="px-2.5 py-1 rounded-lg neon-pill text-xs font-semibold text-success flex items-center gap-1"
              >
                <PlusCircle className="w-3.5 h-3.5" /> Initiative
              </button>
            )}
            <button
              type="button"
              onClick={() => startEdit(selectedObj)}
              aria-label="Edit custom object"
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-text"
              title="Edit"
            >
              <PenTool className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPendingDelete(selectedObj)}
              aria-label="Delete custom object"
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="neon-card rounded-xl p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-primary flex items-center gap-1.5">
                <TypeIcon className="w-4 h-4 shrink-0" />
                {selectedObj.name}
              </h2>
              <div className="text-[11px] text-secondary">
                {schema.label} • {selectedObj.source === 'qr-import' ? 'Imported from QR' : 'Created locally'}
              </div>
            </div>
          </div>

          {Object.keys(selectedObj.fields).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-bg/70 p-2.5 rounded-lg border border-border text-xs">
              {Object.entries(selectedObj.fields).map(([k, v]) => {
                const def = schema.fields.find((f) => f.key === k);
                return (
                  <div key={k}>
                    <strong className="text-muted">{def?.label ?? k}:</strong> {v}
                  </div>
                );
              })}
            </div>
          )}

          <div className="text-xs leading-relaxed whitespace-pre-line text-text/95">
            {selectedObj.description || 'No description provided.'}
          </div>

          {selectedObj.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {selectedObj.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-surface-2 border border-border text-[10px] font-mono text-muted"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {renderDeleteModal()}
      </div>
    );
  }

  // 3. SUB-SELECTOR HUB (Items, Creatures, Spells, Features, Abilities, Handouts)
  if (activeCategory === null) {
    return (
      <div className="h-full overflow-y-auto p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
              <Boxes className="w-4 h-4 text-primary" /> Custom Content Library
            </h2>
            <p className="text-[10px] text-muted">
              Select a category to browse, create, or send homebrew objects to the QR Generator.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="px-2.5 py-1.5 rounded-lg neon-pill text-xs font-semibold text-primary hover:border-primary"
          >
            All Objects ({customObjects.length})
          </button>
        </div>

        <div
          data-testid="custom-content-subselector"
          className="grid grid-cols-2 sm:grid-cols-3 gap-2"
        >
          {CUSTOM_OBJECT_TYPES.map((t) => {
            const schema = CUSTOM_OBJECT_SCHEMAS[t];
            const Icon = TYPE_ICONS[t];
            return (
              <div
                key={t}
                data-testid={`custom-cat-${t}`}
                className="neon-card rounded-xl p-3 flex flex-col justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => setActiveCategory(t)}
                  className="text-left space-y-1.5 flex-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/40 flex items-center justify-center text-primary">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-border font-mono text-[11px] font-bold text-text">
                      {countsByType[t]}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-text">{schema.pluralLabel}</div>
                  <div className="text-[10px] text-muted leading-tight">{schema.subtitle}</div>
                </button>

                <button
                  type="button"
                  onClick={() => startCreate(t)}
                  aria-label={`New ${schema.label}`}
                  className="w-full py-1 rounded-lg neon-pill text-[11px] font-semibold text-primary hover:border-primary flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3" /> New {schema.label}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. CATEGORY LIST VIEW
  const catSchema = activeCategory === 'all' ? null : CUSTOM_OBJECT_SCHEMAS[activeCategory];

  return (
    <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Categories
          </button>
          <h2 className="text-sm font-bold text-primary">
            {catSchema ? catSchema.pluralLabel : 'All Custom Objects'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => startCreate(activeCategory === 'all' ? 'item' : activeCategory)}
          className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> New {catSchema ? catSchema.label : 'Object'}
        </button>
      </div>

      {/* Category Quick Switcher + Search */}
      <div className="shrink-0 space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search custom objects..."
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold shrink-0 ${
              activeCategory === 'all' ? 'neon-pill-active' : 'neon-pill text-muted'
            }`}
          >
            All ({customObjects.length})
          </button>
          {CUSTOM_OBJECT_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveCategory(t)}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold shrink-0 ${
                activeCategory === t ? 'neon-pill-active' : 'neon-pill text-muted'
              }`}
            >
              {CUSTOM_OBJECT_SCHEMAS[t].pluralLabel} ({countsByType[t]})
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {filtered.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <div className="text-xs text-muted">
              No {catSchema ? catSchema.pluralLabel.toLowerCase() : 'custom objects'} saved yet.
            </div>
            <button
              type="button"
              onClick={() => startCreate(activeCategory === 'all' ? 'item' : activeCategory)}
              className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold"
            >
              Create First {catSchema ? catSchema.label : 'Object'}
            </button>
          </div>
        ) : (
          filtered.map((obj) => {
            const schema = CUSTOM_OBJECT_SCHEMAS[obj.type];
            const Icon = TYPE_ICONS[obj.type];
            const fieldSummary = Object.values(obj.fields).slice(0, 3).join(' • ');
            return (
              <div
                key={obj.id}
                data-testid={`custom-obj-${obj.id}`}
                className="neon-card rounded-xl p-2.5 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(obj.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-xs font-bold text-text truncate flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{obj.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-surface-2 text-[9px] text-secondary shrink-0">
                      {schema.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted truncate mt-0.5">
                    {fieldSummary || obj.description || 'Tap to view details'}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => sendObjectToQrGenerator(obj)}
                    aria-label={`Send ${obj.name} to QR Generator`}
                    title="Send to QR Generator"
                    className="p-1.5 rounded-lg neon-pill text-secondary hover:border-secondary"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(obj)}
                    aria-label={`Delete ${obj.name}`}
                    title="Delete"
                    className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {renderDeleteModal()}
    </div>
  );
};
