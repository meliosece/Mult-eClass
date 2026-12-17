import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eraser,
  Maximize2,
  Move,
  PenTool,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { DrawingData, DrawingPoint, DrawingStroke } from '../types/app';

const PRESET_COLORS: { hex: string; name: string }[] = [
  { hex: '#ffffff', name: 'White' },
  { hex: '#ff2a5f', name: 'Crimson' },
  { hex: '#a855f7', name: 'Purple' },
  { hex: '#22d3ee', name: 'Cyan' },
  { hex: '#22d3a6', name: 'Emerald' },
  { hex: '#fbbf24', name: 'Gold' },
  { hex: '#ff6b1a', name: 'Orange' },
  { hex: '#3b82f6', name: 'Blue' },
  { hex: '#94a3b8', name: 'Slate' },
  { hex: '#111827', name: 'Black' },
];

const PEN_SIZES: { size: number; label: string }[] = [
  { size: 2, label: 'XS' },
  { size: 4, label: 'S' },
  { size: 8, label: 'M' },
  { size: 14, label: 'L' },
];

const ERASER_SIZES: { size: number; label: string }[] = [
  { size: 10, label: 'S' },
  { size: 20, label: 'M' },
  { size: 34, label: 'L' },
  { size: 52, label: 'XL' },
];

const MAX_CANVAS_W = 4800;
const MAX_CANVAS_H = 3600;
const EXPAND_STEP_W = 400;
const EXPAND_STEP_H = 300;

interface DrawingCanvasProps {
  data: DrawingData;
  onChange: (next: DrawingData) => void;
}

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: DrawingStroke): void {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.size;

  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
    ctx.fillStyle = 'rgba(0, 0, 0, 1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
  }

  if (stroke.points.length === 1) {
    const p = stroke.points[0];
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, stroke.size / 2), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ data, onChange }) => {
  const [mode, setMode] = useState<'pen' | 'eraser' | 'pan'>('pen');
  const [color, setColor] = useState('#ffffff');
  const [penSize, setPenSize] = useState(4);
  const [eraserSize, setEraserSize] = useState(20);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [undoStack, setUndoStack] = useState<DrawingStroke[][]>([]);
  const [redoStack, setRedoStack] = useState<DrawingStroke[][]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DrawingStroke | null>(null);
  const panDragRef = useRef<{ pointerId: number; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchMidRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const redrawAll = useCallback(
    (strokes: DrawingStroke[], inProgress?: DrawingStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas.getContext('2d');
      } catch {
        return;
      }
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of strokes) {
        drawStrokeOnCtx(ctx, s);
      }
      if (inProgress) {
        drawStrokeOnCtx(ctx, inProgress);
      }
    },
    []
  );

  useEffect(() => {
    redrawAll(data.strokes, activeStrokeRef.current);
  }, [data.strokes, data.width, data.height, redrawAll]);

  const commitStrokes = useCallback(
    (nextStrokes: DrawingStroke[], nextWidth = data.width, nextHeight = data.height) => {
      setUndoStack((prev) => [...prev.slice(-49), data.strokes]);
      setRedoStack([]);
      onChange({
        width: nextWidth,
        height: nextHeight,
        strokes: nextStrokes,
      });
    },
    [data.strokes, data.width, data.height, onChange]
  );

  const canUndo = undoStack.length > 0 || data.strokes.length > 0;
  const canRedo = redoStack.length > 0;

  const handleUndo = () => {
    if (undoStack.length > 0) {
      const prevStrokes = undoStack[undoStack.length - 1];
      setUndoStack((u) => u.slice(0, -1));
      setRedoStack((r) => [...r, data.strokes]);
      onChange({ ...data, strokes: prevStrokes });
    } else if (data.strokes.length > 0) {
      const prevStrokes = data.strokes.slice(0, -1);
      setRedoStack((r) => [...r, data.strokes]);
      onChange({ ...data, strokes: prevStrokes });
    }
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextStrokes = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, data.strokes]);
    onChange({ ...data, strokes: nextStrokes });
  };

  const handleClear = () => {
    if (data.strokes.length === 0) return;
    commitStrokes([]);
  };

  const handleExpandCanvas = () => {
    const nextW = Math.min(MAX_CANVAS_W, data.width + EXPAND_STEP_W);
    const nextH = Math.min(MAX_CANVAS_H, data.height + EXPAND_STEP_H);
    if (nextW === data.width && nextH === data.height) return;
    onChange({ ...data, width: nextW, height: nextH });
  };

  const getCanvasPoint = (clientX: number, clientY: number): DrawingPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: clientX, y: clientY };
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore in jsdom
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pan on touchscreen always moves the canvas
    if (pointersRef.current.size === 2) {
      activeStrokeRef.current = null;
      redrawAll(data.strokes, null);
      const pts = Array.from(pointersRef.current.values());
      pinchMidRef.current = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
        origX: pan.x,
        origY: pan.y,
      };
      return;
    }

    if (mode === 'pan' || e.button === 1) {
      const startX = Number.isFinite(e.clientX) ? e.clientX : 0;
      const startY = Number.isFinite(e.clientY) ? e.clientY : 0;
      panDragRef.current = {
        pointerId: e.pointerId,
        startX,
        startY,
        origX: pan.x,
        origY: pan.y,
      };
      return;
    }

    const pt = getCanvasPoint(e.clientX, e.clientY);
    const stroke: DrawingStroke = {
      id: `stk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tool: mode === 'eraser' ? 'eraser' : 'pen',
      color,
      size: mode === 'eraser' ? eraserSize : penSize,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    redrawAll(data.strokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size === 2 && pinchMidRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      setPan({
        x: pinchMidRef.current.origX + (midX - pinchMidRef.current.x),
        y: pinchMidRef.current.origY + (midY - pinchMidRef.current.y),
      });
      return;
    }

    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      const cx = Number.isFinite(e.clientX) ? e.clientX : panDragRef.current.startX;
      const cy = Number.isFinite(e.clientY) ? e.clientY : panDragRef.current.startY;
      const dx = cx - panDragRef.current.startX;
      const dy = cy - panDragRef.current.startY;
      setPan({
        x: panDragRef.current.origX + dx,
        y: panDragRef.current.origY + dy,
      });
      return;
    }

    if (activeStrokeRef.current) {
      const pt = getCanvasPoint(e.clientX, e.clientY);
      activeStrokeRef.current = {
        ...activeStrokeRef.current,
        points: [...activeStrokeRef.current.points, pt],
      };
      redrawAll(data.strokes, activeStrokeRef.current);
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchMidRef.current = null;
    }
    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      panDragRef.current = null;
    }

    if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;

      // Auto-expand if user draws right near the canvas right or bottom edge
      let nextW = data.width;
      let nextH = data.height;
      for (const p of finished.points) {
        if (p.x > nextW - 32 && nextW < MAX_CANVAS_W) {
          nextW = Math.min(MAX_CANVAS_W, nextW + EXPAND_STEP_W);
        }
        if (p.y > nextH - 32 && nextH < MAX_CANVAS_H) {
          nextH = Math.min(MAX_CANVAS_H, nextH + EXPAND_STEP_H);
        }
      }
      commitStrokes([...data.strokes, finished], nextW, nextH);
    }
  };

  const canExpand = data.width < MAX_CANVAS_W || data.height < MAX_CANVAS_H;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
      {/* Drawing Toolbar Row 1: Tools, History, Expand, Pan Reset */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 bg-surface-2/80 border border-border rounded-xl px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode('pen')}
            aria-label="Pen tool"
            aria-pressed={mode === 'pen'}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${
              mode === 'pen' ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
            }`}
            title="Draw freely"
          >
            <PenTool className="w-3.5 h-3.5" /> Draw
          </button>
          <button
            type="button"
            onClick={() => setMode('eraser')}
            aria-label="Eraser tool"
            aria-pressed={mode === 'eraser'}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${
              mode === 'eraser' ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
            }`}
            title="Eraser"
          >
            <Eraser className="w-3.5 h-3.5" /> Erase
          </button>
          <button
            type="button"
            onClick={() => setMode('pan')}
            aria-label="Move canvas"
            aria-pressed={mode === 'pan'}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition ${
              mode === 'pan' ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
            }`}
            title="Move / pan canvas (or drag with 2 fingers)"
          >
            <Move className="w-3.5 h-3.5" /> Move
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Go back)"
            className="p-1.5 rounded-lg neon-pill text-text hover:border-primary disabled:opacity-35 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo"
            className="p-1.5 rounded-lg neon-pill text-text hover:border-primary disabled:opacity-35 transition"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExpandCanvas}
            disabled={!canExpand}
            aria-label="Expand canvas"
            title={`Expand canvas (+${EXPAND_STEP_W}x${EXPAND_STEP_H})`}
            className="px-2 py-1 rounded-lg neon-pill text-[11px] text-secondary hover:border-secondary disabled:opacity-35 flex items-center gap-1 transition"
          >
            <Maximize2 className="w-3 h-3" /> Expand
          </button>
          <button
            type="button"
            onClick={() => setPan({ x: 0, y: 0 })}
            aria-label="Reset canvas view"
            title="Reset canvas pan position"
            className="p-1.5 rounded-lg neon-pill text-muted hover:text-text transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={data.strokes.length === 0}
            aria-label="Clear canvas"
            title="Clear canvas (undoable)"
            className="p-1.5 rounded-lg neon-pill text-muted hover:text-danger disabled:opacity-35 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Drawing Toolbar Row 2: Colors & Brush/Eraser Sizes */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 bg-surface/90 border border-border rounded-xl px-2 py-1">
        {/* Color Swatches */}
        <div className="flex items-center gap-1 flex-wrap">
          {PRESET_COLORS.map((c) => {
            const active = mode === 'pen' && color.toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  setColor(c.hex);
                  if (mode !== 'pen') setMode('pen');
                }}
                aria-label={`Color ${c.name}`}
                title={c.name}
                className={`w-5 h-5 rounded-full border-2 transition ${
                  active ? 'border-primary scale-110 shadow-neon-sm' : 'border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
          <label
            title="Custom color"
            className="w-5 h-5 rounded-full border border-border overflow-hidden cursor-pointer flex items-center justify-center bg-bg"
          >
            <input
              type="color"
              aria-label="Custom color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                if (mode !== 'pen') setMode('pen');
              }}
              className="w-7 h-7 cursor-pointer border-0 p-0 bg-transparent"
            />
          </label>
        </div>

        {/* Dynamic Size Pills (Pen sizes vs Eraser sizes) */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted font-semibold mr-0.5">
            {mode === 'eraser' ? 'Eraser:' : 'Size:'}
          </span>
          {(mode === 'eraser' ? ERASER_SIZES : PEN_SIZES).map((opt) => {
            const selected = mode === 'eraser' ? eraserSize === opt.size : penSize === opt.size;
            return (
              <button
                key={opt.size}
                type="button"
                onClick={() =>
                  mode === 'eraser' ? setEraserSize(opt.size) : setPenSize(opt.size)
                }
                aria-label={`${mode === 'eraser' ? 'Eraser' : 'Brush'} size ${opt.size}px`}
                aria-pressed={selected}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold transition ${
                  selected ? 'neon-pill-active' : 'neon-pill text-muted hover:text-text'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Movable & Expandable Canvas Viewport */}
      <div
        data-testid="drawing-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        style={{ touchAction: 'none' }}
        className={`relative flex-1 min-h-0 overflow-hidden rounded-xl border border-border bg-bg select-none ${
          mode === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
      >
        <div
          data-testid="drawing-surface"
          style={{
            width: `${data.width}px`,
            height: `${data.height}px`,
            transform: `translate(${pan.x}px, ${pan.y}px)`,
            backgroundImage:
              'radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
          className="bg-surface/95 border border-primary/35 shadow-neon-sm origin-top-left"
        >
          <canvas
            ref={canvasRef}
            data-testid="drawing-canvas"
            width={data.width}
            height={data.height}
            className="block w-full h-full"
          />
        </div>

        {/* Status HUD */}
        <div
          data-testid="canvas-status-hud"
          className="pointer-events-none absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-bg/85 border border-border text-[10px] font-mono text-muted"
        >
          {data.width}×{data.height} • {data.strokes.length} strokes • Pan ({Math.round(pan.x)}, {Math.round(pan.y)})
        </div>
      </div>
    </div>
  );
};
