import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Archive,
  Boxes,
  Camera,
  CheckCircle2,
  PlusCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { VaultCategory } from '../types/app';
import { readAndCompressImageFile } from '../services/vaultDb';
import { CUSTOM_OBJECT_SCHEMAS, DecodedQrResult, decodeQrPayload } from '../services/qrCodec';

export const CameraTool: React.FC = () => {
  const { addVaultItem, saveCustomObject, addCombatant, openTool, showToast } = useApp();

  const [mode, setMode] = useState<'photo' | 'qr'>('photo');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Captured photo draft state
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<VaultCategory>('character-sheet');
  const [photoNotes, setPhotoNotes] = useState('');

  // Scanned QR state
  const [decodedQr, setDecodedQr] = useState<DecodedQrResult | null>(null);
  const [scannedQrImage, setScannedQrImage] = useState<string | null>(null);
  const [manualQrText, setManualQrText] = useState('');
  const [showManualDecode, setShowManualDecode] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
  }, []);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user' = facingMode) => {
      stopCamera();
      setCameraError(null);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Live camera stream unavailable here. Use the Capture / Upload Photo or Scan QR Image button below.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        setStreamActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setCameraError(
          'Camera permission denied or unavailable. Grant Camera permission or use Capture / Upload Photo below.'
        );
      }
    },
    [facingMode, stopCamera]
  );

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Attach stream whenever video element mounts
  useEffect(() => {
    if (streamActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [streamActive, mode]);

  const handleDecodedRawText = useCallback(
    (rawText: string, capturedImage?: string | null) => {
      const result = decodeQrPayload(rawText);
      setDecodedQr(result);
      if (capturedImage) {
        setScannedQrImage(capturedImage);
      } else {
        QRCode.toDataURL(rawText, { width: 420, margin: 2 })
          .then(setScannedQrImage)
          .catch(() => setScannedQrImage(null));
      }
      if (result.isStructured && result.object) {
        const schema = CUSTOM_OBJECT_SCHEMAS[result.object.type];
        showToast('QR Decoded!', `Found ${schema.label}: "${result.object.name}"`);
      } else {
        showToast('QR Scanned', 'Decoded text payload from QR code.');
      }
    },
    [showToast]
  );

  // Continuous live QR scanning loop while in QR mode with active stream
  useEffect(() => {
    if (mode !== 'qr' || !streamActive || decodedQr) return;
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

      const canvas = scanCanvasRef.current ?? document.createElement('canvas');
      scanCanvasRef.current = canvas;
      const w = Math.min(800, video.videoWidth);
      const h = Math.round((video.videoHeight / video.videoWidth) * w);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const found = jsQR(imgData.data, w, h);
      if (found?.data) {
        const snapUrl = canvas.toDataURL('image/jpeg', 0.85);
        handleDecodedRawText(found.data, snapUrl);
      }
    }, 240);

    return () => window.clearInterval(interval);
  }, [mode, streamActive, decodedQr, handleDecodedRawText]);

  const snapLivePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    setCapturedPhotoUrl(dataUrl);
    setPhotoTitle(`Capture ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    stopCamera();
  };

  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await readAndCompressImageFile(file);
      setCapturedPhotoUrl(dataUrl);
      setPhotoTitle(file.name.replace(/\.[^.]+$/, '') || 'Camera Capture');
      stopCamera();
    } catch {
      showToast('Capture Failed', 'Could not read image.');
    }
  };

  const handleSavePhotoToVault = async () => {
    if (!capturedPhotoUrl) return;
    const saved = await addVaultItem({
      title: photoTitle.trim() || 'Camera Photo',
      category: photoCategory,
      dataUrl: capturedPhotoUrl,
      mimeType: 'image/jpeg',
      notes: photoNotes,
      tags: [photoCategory, 'camera'],
    });
    showToast('Saved to Vault', `"${saved.title}" saved in your offline Vault.`);
    setCapturedPhotoUrl(null);
    setPhotoTitle('');
    setPhotoNotes('');
  };

  const handleScanQrFromImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await readAndCompressImageFile(file, 1200, 0.92);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const found = jsQR(imgData.data, canvas.width, canvas.height);
        if (found?.data) {
          handleDecodedRawText(found.data, dataUrl);
        } else {
          showToast('No QR Detected', 'Could not detect a QR code in that image. Try closer framing.');
        }
      };
      img.src = dataUrl;
    } catch {
      showToast('Scan Failed', 'Could not read QR image file.');
    }
  };

  const handleSaveDecodedObject = () => {
    if (!decodedQr) return;
    if (decodedQr.isStructured && decodedQr.object) {
      const saved = saveCustomObject(decodedQr.object);
      const schema = CUSTOM_OBJECT_SCHEMAS[saved.type];
      showToast('Saved to Custom Content', `Saved "${saved.name}" as ${schema.label}.`);
    } else {
      const saved = saveCustomObject({
        type: 'note',
        name: 'Scanned QR Note',
        description: decodedQr.raw,
        fields: { folder: 'QR Scan' },
        tags: ['qr'],
        source: 'qr-import',
      });
      showToast('Saved as Note', `Saved "${saved.name}" in Custom Content.`);
    }
  };

  const handleSaveScannedQrToVault = async () => {
    if (!decodedQr) return;
    let imgUrl = scannedQrImage;
    if (!imgUrl) {
      try {
        imgUrl = await QRCode.toDataURL(decodedQr.raw, { width: 420, margin: 2 });
      } catch {
        imgUrl = '';
      }
    }
    const title =
      decodedQr.isStructured && decodedQr.object
        ? `${decodedQr.object.name} (QR)`
        : `Scanned QR (${new Date().toLocaleDateString()})`;
    await addVaultItem({
      title,
      category: 'qr-code',
      dataUrl: imgUrl || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      mimeType: 'image/png',
      notes: decodedQr.isStructured && decodedQr.object ? decodedQr.object.description : decodedQr.raw,
      tags: ['qr', decodedQr.object?.type ?? 'scan'],
      qrPayload: decodedQr.raw,
      linkedObjectType: decodedQr.object?.type,
    });
    showToast('QR Saved to Vault', `"${title}" stored in your Vault.`);
  };

  const handleSendCreatureToInitiative = () => {
    if (!decodedQr?.isStructured || decodedQr.object?.type !== 'creature') return;
    const obj = decodedQr.object;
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
      notes: `CR ${obj.fields.cr ?? '?'} • QR Creature`,
    });
    showToast('Sent to Initiative', `${obj.name} (Init ${roll}, HP ${hp}, AC ${ac})`);
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-3">
      {/* Header + Mode Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-primary" /> Camera &amp; QR Reader
          </h2>
          <p className="text-[10px] text-muted">
            Snap photos into your Vault or scan tagged QRs to reconstruct objects offline.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('photo');
              setDecodedQr(null);
            }}
            aria-pressed={mode === 'photo'}
            className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 ${
              mode === 'photo' ? 'neon-pill-active' : 'neon-pill text-muted'
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Photo
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('qr');
              setCapturedPhotoUrl(null);
            }}
            aria-pressed={mode === 'qr'}
            className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 ${
              mode === 'qr' ? 'neon-pill-active' : 'neon-pill text-muted'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" /> Scan QR
          </button>
        </div>
      </div>

      {/* PHOTO MODE */}
      {mode === 'photo' && (
        <div className="space-y-2.5">
          {capturedPhotoUrl ? (
            <div className="neon-card rounded-xl p-3 space-y-2.5">
              <div className="rounded-lg overflow-hidden bg-bg border border-border max-h-64 flex items-center justify-center">
                <img
                  src={capturedPhotoUrl}
                  alt="Captured preview"
                  className="max-h-64 w-full object-contain"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  aria-label="Photo title"
                  value={photoTitle}
                  onChange={(e) => setPhotoTitle(e.target.value)}
                  placeholder="Photo title (e.g. Level 5 Character Sheet)"
                  className="neon-input rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                />
                <select
                  aria-label="Photo category"
                  value={photoCategory}
                  onChange={(e) => setPhotoCategory(e.target.value as VaultCategory)}
                  className="neon-input rounded-lg px-2 py-1.5 text-xs"
                >
                  <option value="character-sheet">Character Sheet</option>
                  <option value="map">Map</option>
                  <option value="handout">Handout</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <input
                type="text"
                aria-label="Photo notes"
                value={photoNotes}
                onChange={(e) => setPhotoNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full neon-input rounded-lg px-2.5 py-1.5 text-xs"
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCapturedPhotoUrl(null)}
                  className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retake
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePhotoToVault()}
                  className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
                >
                  <Archive className="w-3.5 h-3.5" /> Save to Vault
                </button>
              </div>
            </div>
          ) : (
            <div className="neon-card rounded-xl p-3 space-y-2.5">
              <div className="rounded-xl overflow-hidden bg-bg border border-border aspect-video max-h-64 flex items-center justify-center relative">
                {streamActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-4 space-y-1.5">
                    <Camera className="w-8 h-8 text-primary/60 mx-auto" />
                    <div className="text-xs text-muted">
                      Start live camera or tap Capture / Upload Photo
                    </div>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/40 rounded-lg p-2">
                  {cameraError}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {!streamActive ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
                  >
                    <Video className="w-3.5 h-3.5" /> Start Camera
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={snapLivePhoto}
                      className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Snap Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = facingMode === 'environment' ? 'user' : 'environment';
                        setFacingMode(next);
                        void startCamera(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Flip
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-2.5 py-1.5 rounded-lg neon-pill text-xs text-danger flex items-center gap-1"
                    >
                      <VideoOff className="w-3.5 h-3.5" /> Stop
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-secondary" /> Capture / Upload Photo
                </button>
                <button
                  type="button"
                  onClick={() => openTool('vault', 1)}
                  className="px-2.5 py-1.5 rounded-lg neon-pill text-xs text-primary flex items-center gap-1 ml-auto"
                >
                  <Archive className="w-3.5 h-3.5" /> Open Vault
                </button>
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                aria-label="Capture photo input"
                onChange={(e) => void handlePhotoFileSelected(e)}
                className="hidden"
              />
            </div>
          )}
        </div>
      )}

      {/* QR SCANNER & TAG DECODER MODE */}
      {mode === 'qr' && (
        <div className="space-y-2.5">
          {!decodedQr ? (
            <div className="neon-card rounded-xl p-3 space-y-2.5">
              <div className="rounded-xl overflow-hidden bg-bg border border-border aspect-video max-h-60 flex items-center justify-center relative">
                {streamActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="w-40 h-40 border-2 border-primary rounded-xl shadow-neon" />
                    </div>
                  </>
                ) : (
                  <div className="text-center p-4 space-y-1.5">
                    <ScanLine className="w-8 h-8 text-secondary/70 mx-auto" />
                    <div className="text-xs text-muted">
                      Point camera at a Mult-eClass QR, scan a QR photo, or decode embedded tags
                    </div>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/40 rounded-lg p-2">
                  {cameraError}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {!streamActive ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
                  >
                    <ScanLine className="w-3.5 h-3.5" /> Start Live QR Scan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-2.5 py-1.5 rounded-lg neon-pill text-xs text-danger flex items-center gap-1"
                  >
                    <VideoOff className="w-3.5 h-3.5" /> Stop Scanner
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => qrFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-secondary" /> Scan QR Image
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualDecode((s) => !s)}
                  className="px-2.5 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5 text-primary" /> Decode QR Tags
                </button>
              </div>

              <input
                ref={qrFileInputRef}
                type="file"
                accept="image/*"
                aria-label="Scan QR from image file"
                onChange={(e) => void handleScanQrFromImageFile(e)}
                className="hidden"
              />

              {showManualDecode && (
                <div className="space-y-1.5 pt-1 border-t border-border">
                  <textarea
                    rows={3}
                    aria-label="Paste QR tagged payload"
                    value={manualQrText}
                    onChange={(e) => setManualQrText(e.target.value)}
                    placeholder="Paste raw QR payload (e.g. [MEC:V1][TYPE:item][NAME:Sunblade][RARITY:Rare][COST:3000 gp][DESC:...])"
                    className="w-full neon-input rounded-lg p-2 text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={!manualQrText.trim()}
                    onClick={() => handleDecodedRawText(manualQrText)}
                    className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold disabled:opacity-40"
                  >
                    Reconstruct Object from Tags
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* RECONSTRUCTED DECODED QR CARD */
            <div
              data-testid="decoded-qr-result"
              className="neon-card neon-card-active rounded-xl p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-success">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {decodedQr.isStructured && decodedQr.object
                    ? `Reconstructed ${CUSTOM_OBJECT_SCHEMAS[decodedQr.object.type].label}`
                    : 'Decoded QR Text'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDecodedQr(null);
                    setScannedQrImage(null);
                    setManualQrText('');
                  }}
                  className="px-2 py-1 rounded-lg neon-pill text-[11px] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Scan Another
                </button>
              </div>

              {decodedQr.isStructured && decodedQr.object ? (
                <div className="bg-bg/75 border border-border rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-primary">{decodedQr.object.name}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-secondary/20 border border-secondary/50 text-[10px] font-bold uppercase text-secondary">
                      {CUSTOM_OBJECT_SCHEMAS[decodedQr.object.type].label}
                    </span>
                  </div>

                  {Object.keys(decodedQr.object.fields).length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-surface/80 p-2 rounded-lg border border-border/60">
                      {Object.entries(decodedQr.object.fields).map(([k, v]) => {
                        const def = CUSTOM_OBJECT_SCHEMAS[decodedQr.object!.type].fields.find(
                          (f) => f.key === k
                        );
                        return (
                          <div key={k}>
                            <strong className="text-muted">{def?.label ?? k}:</strong> {v}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {decodedQr.object.description && (
                    <div className="text-xs leading-relaxed text-text/95 whitespace-pre-line">
                      {decodedQr.object.description}
                    </div>
                  )}

                  {decodedQr.object.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {decodedQr.object.tags.map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded bg-surface-2 text-[10px] font-mono text-muted"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-bg/75 border border-border rounded-xl p-2.5 text-xs font-mono break-all text-text">
                  {decodedQr.raw}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveDecodedObject}
                  className="px-3 py-1.5 rounded-lg neon-btn text-xs font-bold flex items-center gap-1"
                >
                  <Boxes className="w-3.5 h-3.5" />
                  {decodedQr.isStructured && decodedQr.object
                    ? `Save as ${CUSTOM_OBJECT_SCHEMAS[decodedQr.object.type].label}`
                    : 'Save as Note'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveScannedQrToVault()}
                  className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold flex items-center gap-1"
                >
                  <Archive className="w-3.5 h-3.5 text-primary" /> Save QR to Vault
                </button>
                {decodedQr.isStructured && decodedQr.object?.type === 'creature' && (
                  <button
                    type="button"
                    onClick={handleSendCreatureToInitiative}
                    className="px-3 py-1.5 rounded-lg neon-pill text-xs font-semibold text-success flex items-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Send to Initiative
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
