import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Archive,
  Boxes,
  Check,
  Copy,
  Download,
  Maximize2,
  QrCode,
  X,
} from 'lucide-react';
import { useApp, useBackHandler } from '../state/AppContext';
import { CustomObjectType } from '../types/app';
import {
  CUSTOM_OBJECT_SCHEMAS,
  CUSTOM_OBJECT_TYPES,
  encodeCustomObjectToQr,
} from '../services/qrCodec';

export const QrGeneratorTool: React.FC = () => {
  const {
    customObjects,
    saveCustomObject,
    addVaultItem,
    qrGeneratorDraft,
    setQrGeneratorDraft,
    showToast,
  } = useApp();

  const [objType, setObjType] = useState<CustomObjectType>('item');
  const [name, setName] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [showFullscreenQr, setShowFullscreenQr] = useState(false);
  const [showRawTags, setShowRawTags] = useState(false);
  const [copied, setCopied] = useState(false);

  useBackHandler(showFullscreenQr, () => setShowFullscreenQr(false));

  // Hydrate form when another tool (e.g. Custom Content) sends an object to QR Generator
  useEffect(() => {
    if (!qrGeneratorDraft) return;
    setObjType(qrGeneratorDraft.type);
    setName(qrGeneratorDraft.name);
    setFields({ ...(qrGeneratorDraft.fields ?? {}) });
    setDescription(qrGeneratorDraft.description ?? '');
    setTagsText((qrGeneratorDraft.tags ?? []).join(', '));
    setQrGeneratorDraft(null);
  }, [qrGeneratorDraft, setQrGeneratorDraft]);

  const schema = CUSTOM_OBJECT_SCHEMAS[objType];

  const parsedTags = useMemo(
    () =>
      tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsText]
  );

  const encodedPayload = useMemo(() => {
    const hasContent =
      name.trim().length > 0 ||
      description.trim().length > 0 ||
      Object.values(fields).some((v) => v.trim().length > 0);
    if (!hasContent) return '';
    return encodeCustomObjectToQr({
      type: objType,
      name: name.trim() || `Unnamed ${schema.label}`,
      description,
      fields,
      tags: parsedTags,
    });
  }, [objType, name, description, fields, parsedTags, schema.label]);

  useEffect(() => {
    let active = true;
    if (!encodedPayload) {
      setQrDataUrl('');
      setQrError(null);
      return;
    }

    QRCode.toDataURL(encodedPayload, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09070f',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(() => {
        if (active) {
          setQrDataUrl('');
          setQrError('Payload too large for a single QR code — shorten the description slightly.');
        }
      });

    return () => {
      active = false;
    };
  }, [encodedPayload]);

  const handleLoadExisting = (id: string) => {
    const found = customObjects.find((o) => o.id === id);
    if (!found) return;
    setObjType(found.type);
    setName(found.name);
    setFields({ ...found.fields });
    setDescription(found.description);
    setTagsText(found.tags.join(', '));
  };

  const handleSaveToCustomContent = () => {
    if (!name.trim()) {
      showToast('Name Required', `Enter a name for this ${schema.label} first.`);
      return;
    }
    const saved = saveCustomObject({
      type: objType,
      name: name.trim(),
      description,
      fields,
      tags: parsedTags,
      source: 'created',
    });
    showToast('Saved to Custom Content', `"${saved.name}" saved under ${schema.pluralLabel}.`);
  };

  const handleSaveQrToVault = async () => {
    if (!qrDataUrl || !encodedPayload) return;
    const title = name.trim() ? `${name.trim()} (QR)` : `${schema.label} QR`;
    await addVaultItem({
      title,
      category: 'qr-code',
      dataUrl: qrDataUrl,
      mimeType: 'image/png',
      notes: `${schema.label} tagged QR`,
      tags: [objType, 'qr', ...parsedTags].slice(0, 6),
      qrPayload: encodedPayload,
      linkedObjectType: objType,
    });
    showToast('QR Saved to Vault', `Saved "${title}" into your offline Vault.`);
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const slug = (name.trim() || objType).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `mult-eclass-${objType}-${slug}.png`;
    a.click();
  };

  const handleCopyPayload = async () => {
    if (!encodedPayload) return;
    try {
      await navigator.clipboard.writeText(encodedPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore if clipboard blocked
    }
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-primary" /> Tagged Object QR Generator
          </h2>
          <p className="text-[10px] text-muted">
            Encode items, creatures, spells, features, or abilities into scannable tagged QRs offline.
          </p>
        </div>

        {customObjects.length > 0 && (
          <select
            aria-label="Load existing custom object"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                handleLoadExisting(e.target.value);
                e.target.value = '';
              }
            }}
            className="neon-input rounded-lg px-2 py-1 text-[11px] max-w-[200px]"
          >
            <option value="">Load from Custom Content...</option>
            {customObjects.map((o) => (
              <option key={o.id} value={o.id}>
                [{CUSTOM_OBJECT_SCHEMAS[o.type].label}] {o.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Object Type Selector */}
      <div className="flex flex-wrap gap-1">
        {CUSTOM_OBJECT_TYPES.map((t) => {
          const def = CUSTOM_OBJECT_SCHEMAS[t];
          return (
            <button
              key={t}
              type="button"
              onClick={() => {
                setObjType(t);
                setFields({});
              }}
              aria-pressed={objType === t}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition ${
                objType === t ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
              }`}
            >
              {def.label}
            </button>
          );
        })}
      </div>

      {/* Main Split: Form Panel + Live QR Output */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Structured Object Form */}
        <div className="neon-card rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-primary">
            {schema.label} Details
          </div>

          <div>
            <label className="text-[10px] text-muted font-semibold">Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. ${
                objType === 'item'
                  ? 'Flame Tongue Longsword'
                  : objType === 'creature'
                  ? 'Shadow Drake'
                  : objType === 'spell'
                  ? 'Astral Lance'
                  : `Custom ${schema.label}`
              }`}
              aria-label="Object name"
              className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {schema.fields.map((f) => (
              <div key={f.key}>
                <label className="text-[10px] text-muted font-semibold">
                  {f.label} <span className="font-mono text-[9px] text-secondary">[{f.tag}]</span>
                </label>
                {f.options ? (
                  <select
                    aria-label={f.label}
                    value={fields[f.key] ?? ''}
                    onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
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
                    value={fields[f.key] ?? ''}
                    onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="text-[10px] text-muted font-semibold">
              Description <span className="font-mono text-[9px] text-secondary">[DESC]</span>
            </label>
            <textarea
              rows={3}
              aria-label="Object description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter rules text, lore, stats, or effects..."
              className="w-full neon-input rounded-lg p-2 text-xs resize-y"
            />
          </div>

          <div>
            <label className="text-[10px] text-muted font-semibold">Tags (comma separated)</label>
            <input
              type="text"
              aria-label="Object tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="homebrew, loot, boss"
              className="w-full neon-input rounded-lg px-2.5 py-1 text-xs font-mono"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveToCustomContent}
            className="w-full py-1.5 rounded-lg neon-pill text-xs font-bold text-primary hover:border-primary flex items-center justify-center gap-1.5"
          >
            <Boxes className="w-3.5 h-3.5" /> Save to Custom Content
          </button>
        </div>

        {/* Live QR Preview & Actions */}
        <div className="neon-card rounded-xl p-3 flex flex-col items-center justify-between gap-2.5">
          <div className="w-full flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
              Scannable QR Output
            </span>
            {encodedPayload && (
              <span className="text-[10px] font-mono text-muted">
                {encodedPayload.length} chars
              </span>
            )}
          </div>

          <div className="w-full flex-1 flex flex-col items-center justify-center py-2">
            {qrError ? (
              <div className="text-xs text-danger text-center p-3 rounded-lg bg-danger/10 border border-danger/40">
                {qrError}
              </div>
            ) : qrDataUrl ? (
              <div className="p-2.5 rounded-xl bg-white shadow-neon-sm">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${name || schema.label}`}
                  data-testid="generated-qr-image"
                  className="w-48 h-48 sm:w-56 sm:h-56 object-contain"
                />
              </div>
            ) : (
              <div className="w-48 h-48 rounded-xl border border-dashed border-border flex flex-col items-center justify-center text-center p-4 gap-1.5 text-muted">
                <QrCode className="w-8 h-8 opacity-40" />
                <span className="text-[11px]">
                  Fill in the {schema.label.toLowerCase()} details to generate a tagged QR code
                </span>
              </div>
            )}
          </div>

          <div className="w-full grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={() => void handleSaveQrToVault()}
              className="py-1.5 px-2 rounded-lg neon-btn text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Archive className="w-3.5 h-3.5" /> Save to Vault
            </button>
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={() => setShowFullscreenQr(true)}
              className="py-1.5 px-2 rounded-lg neon-pill text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Maximize2 className="w-3.5 h-3.5 text-primary" /> Full Screen
            </button>
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={handleDownloadPng}
              className="py-1.5 px-2 rounded-lg neon-pill text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5 text-secondary" /> Export PNG
            </button>
            <button
              type="button"
              disabled={!encodedPayload}
              onClick={() => setShowRawTags((s) => !s)}
              className="py-1.5 px-2 rounded-lg neon-pill text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
            >
              {showRawTags ? 'Hide Tags' : 'Inspect Tags'}
            </button>
          </div>

          {showRawTags && encodedPayload && (
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between text-[10px] text-muted">
                <span>Embedded QR Tag Payload</span>
                <button
                  type="button"
                  onClick={() => void handleCopyPayload()}
                  className="flex items-center gap-0.5 text-primary hover:underline"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre
                data-testid="qr-encoded-payload"
                className="w-full p-2 rounded-lg bg-bg border border-border text-[10px] font-mono text-text whitespace-pre-wrap break-all max-h-28 overflow-y-auto"
              >
                {encodedPayload}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Bright QR Modal for Easy Table-Side Scanning */}
      {showFullscreenQr && qrDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full screen QR code"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 gap-3"
          onClick={() => setShowFullscreenQr(false)}
        >
          <div
            className="bg-white rounded-2xl p-4 shadow-neon flex flex-col items-center gap-2 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-slate-900">
              <div>
                <div className="text-sm font-extrabold">{name.trim() || schema.label}</div>
                <div className="text-[11px] text-slate-600">{schema.label} • Mult-eClass QR</div>
              </div>
              <button
                type="button"
                onClick={() => setShowFullscreenQr(false)}
                aria-label="Close full screen QR"
                className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={qrDataUrl} alt="Full Screen QR" className="w-64 h-64 sm:w-72 sm:h-72" />
            <div className="text-[10px] text-slate-500 text-center">
              Scan with Mult-eClass Camera tool to reconstruct this {schema.label.toLowerCase()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
