import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  QrCode,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { VaultCategory, VaultItem } from '../types/app';
import { loadVaultMedia, readAndCompressImageFile } from '../services/vaultDb';
import { CUSTOM_OBJECT_SCHEMAS, decodeQrPayload } from '../services/qrCodec';

const VAULT_CATEGORIES: { id: VaultCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'character-sheet', label: 'Character Sheet' },
  { id: 'map', label: 'Map' },
  { id: 'handout', label: 'Handout' },
  { id: 'qr-code', label: 'QR Code' },
  { id: 'other', label: 'Other' },
];

const CATEGORY_LABEL: Record<VaultCategory, string> = {
  'character-sheet': 'Character Sheet',
  map: 'Map',
  handout: 'Handout',
  'qr-code': 'QR Code',
  other: 'Other',
};

export const VaultTool: React.FC = () => {
  const {
    vaultItems,
    addVaultItem,
    updateVaultItem,
    deleteVaultItem,
    saveCustomObject,
    openTool,
    showToast,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<VaultCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [mediaMap, setMediaMap] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<VaultItem | null>(null);
  const [uploadCategory, setUploadCategory] = useState<VaultCategory>('character-sheet');

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useBackHandler(pendingDelete !== null, () => setPendingDelete(null));
  useBackHandler(selectedId !== null && pendingDelete === null, () => {
    setSelectedId(null);
    setZoom(1);
    setRotation(0);
  });

  // Load media dataURLs from offline IndexedDB vault store
  useEffect(() => {
    let active = true;
    for (const item of vaultItems) {
      if (mediaMap[item.id]) continue;
      void loadVaultMedia(item.id).then((url) => {
        if (active && url) {
          setMediaMap((prev) => ({ ...prev, [item.id]: url }));
        }
      });
    }
    return () => {
      active = false;
    };
  }, [vaultItems, mediaMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vaultItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.notes.toLowerCase().includes(q) &&
        !item.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [vaultItems, categoryFilter, search]);

  const selectedItem = vaultItems.find((v) => v.id === selectedId) ?? null;

  const handleFileCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl, mimeType } = await readAndCompressImageFile(file);
      const baseName = file.name.replace(/\.[^.]+$/, '') || CATEGORY_LABEL[uploadCategory];
      const created = await addVaultItem({
        title: baseName,
        category: uploadCategory,
        dataUrl,
        mimeType,
        notes: '',
        tags: [uploadCategory],
      });
      setMediaMap((prev) => ({ ...prev, [created.id]: dataUrl }));
      showToast('Saved to Vault', `"${created.title}" stored offline.`);
      setSelectedId(created.id);
    } catch {
      showToast('Photo Import Failed', 'Could not load that image file.');
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    await deleteVaultItem(id);
    setPendingDelete(null);
    if (selectedId === id) {
      setSelectedId(null);
    }
    showToast('Removed from Vault', 'Item deleted locally.');
  };

  const handleReconstructFromQr = (item: VaultItem) => {
    if (!item.qrPayload) return;
    const decoded = decodeQrPayload(item.qrPayload);
    if (!decoded.isStructured || !decoded.object) {
      showToast('No Structured Tags', 'This QR does not contain Mult-eClass object tags.');
      return;
    }
    const saved = saveCustomObject(decoded.object);
    const schema = CUSTOM_OBJECT_SCHEMAS[saved.type];
    showToast('Saved to Custom Content', `Saved "${saved.name}" as ${schema.label}.`);
  };

  const renderDeleteModal = () =>
    pendingDelete && (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirm delete vault item"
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
              <h3 className="text-sm font-bold text-text">Delete Vault Item?</h3>
              <p className="text-xs text-muted mt-0.5 break-words">
                Permanently remove <strong className="text-text">"{pendingDelete.title}"</strong> from the Vault?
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
              onClick={() => void confirmDelete()}
              className="px-3 py-1.5 rounded-lg bg-danger text-white text-xs font-bold"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );

  if (selectedItem) {
    const imgSrc = mediaMap[selectedItem.id];
    return (
      <div className="h-full flex flex-col p-3 gap-2 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setZoom(1);
              setRotation(0);
            }}
            className="px-2.5 py-1 rounded-lg neon-pill text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Vault
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 rounded-lg neon-pill text-text"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono text-primary px-1">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 rounded-lg neon-pill text-text"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              aria-label="Rotate image"
              className="p-1.5 rounded-lg neon-pill text-text"
              title="Rotate 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPendingDelete(selectedItem)}
              aria-label="Delete vault item"
              className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger"
              title="Delete item"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Editable Title & Category */}
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            type="text"
            value={selectedItem.title}
            onChange={(e) => updateVaultItem(selectedItem.id, { title: e.target.value })}
            aria-label="Vault item title"
            className="flex-1 neon-input rounded-lg px-2.5 py-1 text-xs font-bold"
          />
          <select
            aria-label="Vault item category"
            value={selectedItem.category}
            onChange={(e) =>
              updateVaultItem(selectedItem.id, { category: e.target.value as VaultCategory })
            }
            className="neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            {VAULT_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Zoomable Photo Stage */}
        <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-border bg-bg flex items-center justify-center p-2">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={selectedItem.title}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
              className="max-w-full max-h-full object-contain transition-transform duration-150 rounded-lg"
            />
          ) : (
            <div className="text-xs text-muted">Loading offline image...</div>
          )}
        </div>

        {/* Optional QR Payload Actions & Notes */}
        <div className="shrink-0 space-y-1.5">
          {selectedItem.qrPayload && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-secondary/10 border border-secondary/40">
              <div className="text-[10px] font-mono text-text truncate flex items-center gap-1.5 min-w-0">
                <QrCode className="w-3.5 h-3.5 text-secondary shrink-0" />
                <span className="truncate">{selectedItem.qrPayload}</span>
              </div>
              <button
                type="button"
                onClick={() => handleReconstructFromQr(selectedItem)}
                className="px-2 py-1 rounded-lg neon-btn text-[10px] font-bold flex items-center gap-1 shrink-0"
              >
                <Sparkles className="w-3 h-3" /> Import Object
              </button>
            </div>
          )}
          <input
            type="text"
            value={selectedItem.notes}
            onChange={(e) => updateVaultItem(selectedItem.id, { notes: e.target.value })}
            placeholder="Add notes (e.g. Level 5 Paladin sheet, Session 12 map)..."
            className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
          />
        </div>

        {renderDeleteModal()}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 gap-2.5 overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
            <Archive className="w-4 h-4 text-primary" /> Offline Photo &amp; QR Vault
          </h2>
          <p className="text-[10px] text-muted">
            Store character sheets, table maps, handouts, and saved QR codes locally.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            aria-label="Capture category"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as VaultCategory)}
            className="neon-input rounded-lg px-2 py-1 text-[11px]"
          >
            {VAULT_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
          >
            <Camera className="w-3.5 h-3.5" /> Snap Photo
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5 text-secondary" /> Import
          </button>
          <button
            type="button"
            onClick={() => openTool('camera', 1)}
            className="px-2 py-1.5 rounded-lg neon-pill text-xs font-semibold text-primary hover:border-primary"
            title="Open full Camera & QR Scanner tool"
          >
            Live Cam
          </button>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Take photo for vault"
          onChange={(e) => void handleFileCapture(e)}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          aria-label="Import photo into vault"
          onChange={(e) => void handleFileCapture(e)}
          className="hidden"
        />
      </div>

      {/* Search & Category Tabs */}
      <div className="shrink-0 space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved character sheets, maps, QRs..."
            className="w-full neon-input rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {VAULT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 border ${
                categoryFilter === c.id ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vault Photo Grid */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 gap-2">
            <ImageIcon className="w-8 h-8 text-muted/50" />
            <div className="text-xs font-semibold text-text">Your Vault is empty</div>
            <p className="text-[11px] text-muted max-w-xs">
              Snap a photo of a character sheet or battle map, import an image, or save generated/scanned QR codes here for instant offline viewing.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {filtered.map((item) => {
              const src = mediaMap[item.id];
              return (
                <div
                  key={item.id}
                  data-testid={`vault-card-${item.id}`}
                  className="neon-card rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="aspect-[4/3] w-full bg-bg flex items-center justify-center overflow-hidden relative"
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-muted/40" />
                    )}
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-bg/85 border border-border text-[9px] font-bold text-primary">
                      {CATEGORY_LABEL[item.category]}
                    </span>
                  </button>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="text-xs font-bold text-text truncate">{item.title}</div>
                      <div className="text-[9px] text-muted truncate">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1 rounded text-muted hover:text-danger shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {renderDeleteModal()}
    </div>
  );
};
