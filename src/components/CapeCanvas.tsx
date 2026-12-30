import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Maximize2, Scissors } from 'lucide-react';
import { CAPE_BELL_POLYGON, CAPE_GUIDES } from '../data/capeSilhouette';
import { renderCutoutMaskCanvas } from '../data/cutoutPresets';
import type { CapeDefinition } from '../data/capes';
import type {
  BaseLayer,
  CutoutBrushSettings,
  CutoutShape,
  CutoutStroke,
  EditorMode,
  Layer,
} from '../types/editor';
import type { Translations } from '../i18n/translations';
import {
  drawSingleLayerToCtx,
  loadCachedImage,
  preloadAllLayerAssets,
} from '../engine/canvasRenderer';

interface CapeCanvasProps {
  t: Translations;
  cape: CapeDefinition;
  base: BaseLayer;
  layers: Layer[];
  selectedIds: string[];
  showGuides: boolean;
  editorMode: EditorMode;
  cutout: CutoutShape;
  brush: CutoutBrushSettings;
  onSelectIds: (ids: string[]) => void;
  onSelectLayer: (id: string, opts: { ctrlKey: boolean; shiftKey: boolean }) => void;
  onUpdateLayer: (id: string, patch: Partial<Layer>, commit?: boolean) => void;
  onMoveSelectedLayers: (positions: Record<string, { x: number; y: number }>, commit: boolean) => void;
  onBeginCutoutStroke: () => void;
  onUpdateCutoutStrokesLive: (strokes: CutoutStroke[]) => void;
  onDropFile: (file: File) => void;
}

type HandleKind = 'move' | 'group-move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e' | 'rot';

interface DragState {
  kind: HandleKind;
  layerId: string;
  startX: number;
  startY: number;
  orig: { x: number; y: number; width: number; height: number; rotation: number };
  groupOrig?: Record<string, { x: number; y: number }>;
}

const CANVAS_SIZE = 720;

export function CapeCanvas({
  t,
  cape,
  base,
  layers,
  selectedIds,
  showGuides,
  editorMode,
  cutout,
  brush,
  onSelectIds,
  onSelectLayer,
  onUpdateLayer,
  onMoveSelectedLayers,
  onBeginCutoutStroke,
  onUpdateCutoutStrokesLive,
  onDropFile,
}: CapeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const checkerPatternRef = useRef<CanvasPattern | null>(null);
  const paintingRef = useRef<CutoutStroke | null>(null);

  const [zoom, setZoom] = useState(1);
  const [assetTick, setAssetTick] = useState(0);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [snapX, setSnapX] = useState(false);
  const [snapY, setSnapY] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [hoverPos, setHoverPos] = useState<{ u: number; v: number } | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const singleSelectedLayer =
    selectedIds.length === 1 ? layers.find((l) => l.id === selectedIds[0]) ?? null : null;

  const groupBounds = useMemo(() => {
    if (selectedIds.length <= 1) return null;
    const sel = layers.filter((l) => selectedSet.has(l.id) && l.visible);
    if (sel.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const l of sel) {
      const rad = (l.rotation * Math.PI) / 180;
      const hw = l.width / 2;
      const hh = l.height / 2;
      const extX = Math.abs(hw * Math.cos(rad)) + Math.abs(hh * Math.sin(rad));
      const extY = Math.abs(hw * Math.sin(rad)) + Math.abs(hh * Math.cos(rad));
      minX = Math.min(minX, l.x - extX);
      maxX = Math.max(maxX, l.x + extX);
      minY = Math.min(minY, l.y - extY);
      maxY = Math.max(maxY, l.y + extY);
    }
    return { minX, minY, maxX, maxY, layers: sel };
  }, [layers, selectedIds.length, selectedSet]);

  // Preload images, decals, vanilla mask, and custom cutout masks
  useEffect(() => {
    let alive = true;
    const tasks: Array<Promise<unknown>> = [preloadAllLayerAssets(layers)];
    if (cutout.customMaskSrc) {
      tasks.push(loadCachedImage(cutout.customMaskSrc).catch(() => {}));
    }
    if (cape.vanillaMask) {
      tasks.push(loadCachedImage(cape.vanillaMask).catch(() => {}));
    }
    Promise.all(tasks).then(() => {
      if (alive) setAssetTick((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, [layers, cutout.customMaskSrc, cape.vanillaMask]);

  // Re-render canvas whenever webfonts finish downloading
  useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts) return;
    const onDone = () => setAssetTick((v) => v + 1);
    fonts.addEventListener('loadingdone', onDone);
    return () => {
      fonts.removeEventListener('loadingdone', onDone);
    };
  }, []);

  // Draw bell-shaped UV cape whiteboard + checkerboard cutout + masked layers + guides + brush reticle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = CANVAS_SIZE;
    canvas.width = sz * dpr;
    canvas.height = sz * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sz, sz);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sz, sz);

    if (!maskCanvasRef.current) maskCanvasRef.current = document.createElement('canvas');
    if (!compositeCanvasRef.current) compositeCanvasRef.current = document.createElement('canvas');
    const maskCanvas = maskCanvasRef.current;
    const compCanvas = compositeCanvasRef.current;
    if (compCanvas.width !== sz || compCanvas.height !== sz) {
      compCanvas.width = sz;
      compCanvas.height = sz;
    }

    const traceBell = () => {
      ctx.beginPath();
      CAPE_BELL_POLYGON.forEach(([u, v], i) => {
        const px = u * sz;
        const py = v * sz;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
    };

    if (!checkerPatternRef.current) {
      const tile = document.createElement('canvas');
      tile.width = 20;
      tile.height = 20;
      const tctx = tile.getContext('2d')!;
      tctx.fillStyle = '#f8fafc';
      tctx.fillRect(0, 0, 20, 20);
      tctx.fillStyle = '#e2e8f0';
      tctx.fillRect(0, 0, 10, 10);
      tctx.fillRect(10, 10, 10, 10);
      checkerPatternRef.current = ctx.createPattern(tile, 'repeat');
    }

    renderCutoutMaskCanvas(maskCanvas, cutout, cape.hemType, sz, false, cape.vanillaMask);

    const cctx = compCanvas.getContext('2d')!;
    cctx.save();
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.globalCompositeOperation = 'source-over';
    cctx.clearRect(0, 0, sz, sz);
    cctx.fillStyle = base.color;
    cctx.fillRect(0, 0, sz, sz);
    for (const layer of layers) {
      drawSingleLayerToCtx(cctx, layer, sz, sz);
    }
    cctx.globalCompositeOperation = 'destination-in';
    cctx.drawImage(maskCanvas, 0, 0);
    cctx.restore();

    ctx.save();
    traceBell();
    ctx.fillStyle = checkerPatternRef.current ?? '#f1f5f9';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(compCanvas, 0, 0, sz, sz);
    ctx.restore();

    if (showGuides) {
      ctx.save();
      traceBell();
      ctx.clip();

      const foldY = CAPE_GUIDES.shoulderFoldV * sz;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, foldY);
      ctx.lineTo(sz, foldY);
      ctx.stroke();

      const gz = CAPE_GUIDES.safeZone;
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        gz.uMin * sz,
        gz.vMin * sz,
        (gz.uMax - gz.uMin) * sz,
        (gz.vMax - gz.vMin) * sz
      );

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sz / 2, 0);
      ctx.lineTo(sz / 2, sz);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    traceBell();
    ctx.strokeStyle = editorMode === 'cutout' ? '#94a3b8' : '#cbd5e1';
    ctx.lineWidth = 1.5;
    if (editorMode === 'cutout') ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.restore();

    if (showGuides) {
      ctx.save();
      const foldY = CAPE_GUIDES.shoulderFoldV * sz;
      ctx.font = '600 11px "Inter", "Microsoft YaHei", sans-serif';
      const drawPill = (text: string, x: number, y: number, fg: string, align: 'left' | 'center') => {
        const tw = ctx.measureText(text).width;
        const pw = tw + 12;
        const px = align === 'center' ? x - pw / 2 : x;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(px, y - 9, pw, 18, 9);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, px + pw / 2, y);
      };
      drawPill(t.guideShoulder, 12, foldY - 12, '#d97706', 'left');
      const gz = CAPE_GUIDES.safeZone;
      drawPill(t.guideSafeZone, ((gz.uMin + gz.uMax) / 2) * sz, gz.vMin * sz + 14, '#0284c7', 'center');
      ctx.restore();
    }

    if (snapX) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sz / 2, 0);
      ctx.lineTo(sz / 2, sz);
      ctx.stroke();
      ctx.restore();
    }
    if (snapY) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, sz / 2);
      ctx.lineTo(sz, sz / 2);
      ctx.stroke();
      ctx.restore();
    }

    if (editorMode === 'cutout' && !base.locked && hoverPos) {
      const r = Math.max(4, (brush.size * sz) / 2);
      const drawRing = (u: number, v: number, mirror: boolean) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(u * sz, v * sz, r, 0, Math.PI * 2);
        ctx.fillStyle =
          brush.tool === 'erase' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)';
        ctx.fill();
        ctx.strokeStyle = brush.tool === 'erase' ? '#ef4444' : '#10b981';
        ctx.lineWidth = mirror ? 1.4 : 2;
        if (brush.tool === 'erase' || mirror) ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      };
      drawRing(hoverPos.u, hoverPos.v, false);
      if (brush.symmetryX) {
        drawRing(1 - hoverPos.u, hoverPos.v, true);
      }
    }
  }, [base, layers, cape.hemType, cape.vanillaMask, cutout, showGuides, snapX, snapY, assetTick, editorMode, brush, hoverPos, t]);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      u: (clientX - rect.left) / rect.width,
      v: (clientY - rect.top) / rect.height,
    };
  };

  const hitTestLayer = (u: number, v: number): Layer | null => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (!l.visible) continue;
      const dx = u - l.x;
      const dy = v - l.y;
      const rad = (-l.rotation * Math.PI) / 180;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= l.width / 2 + 0.01 && Math.abs(ly) <= l.height / 2 + 0.01) {
        return l;
      }
    }
    return null;
  };

  const startSingleDrag = (kind: HandleKind, layer: Layer, e: React.PointerEvent) => {
    e.stopPropagation();
    if (layer.locked) return;
    setDrag({
      kind,
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      orig: {
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
        rotation: layer.rotation,
      },
    });
  };

  const startGroupDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    const groupOrig: Record<string, { x: number; y: number }> = {};
    for (const l of layers) {
      if (selectedSet.has(l.id) && !l.locked) {
        groupOrig[l.id] = { x: l.x, y: l.y };
      }
    }
    if (Object.keys(groupOrig).length === 0) return;
    setDrag({
      kind: 'group-move',
      layerId: '',
      startX: e.clientX,
      startY: e.clientY,
      orig: { x: 0, y: 0, width: 0, height: 0, rotation: 0 },
      groupOrig,
    });
  };

  // Single-layer & group-move drag tracking
  useEffect(() => {
    if (!drag) return;

    const onMove = (e: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;

      if (drag.kind === 'group-move' && drag.groupOrig) {
        const next: Record<string, { x: number; y: number }> = {};
        for (const [id, o] of Object.entries(drag.groupOrig)) {
          next[id] = { x: o.x + dx, y: o.y + dy };
        }
        onMoveSelectedLayers(next, false);
        return;
      }

      const orig = drag.orig;

      if (drag.kind === 'move') {
        let nx = orig.x + dx;
        let ny = orig.y + dy;
        const sx = Math.abs(nx - 0.5) < 0.014;
        const sy = Math.abs(ny - 0.5) < 0.014;
        if (sx) nx = 0.5;
        if (sy) ny = 0.5;
        setSnapX(sx);
        setSnapY(sy);
        onUpdateLayer(drag.layerId, { x: nx, y: ny }, false);
        return;
      }

      if (drag.kind === 'rot') {
        const cx = rect.left + orig.x * rect.width;
        const cy = rect.top + orig.y * rect.height;
        let deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        onUpdateLayer(drag.layerId, { rotation: Math.round(deg) }, false);
        return;
      }

      const rad = (-orig.rotation * Math.PI) / 180;
      const ldx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ldy = dx * Math.sin(rad) + dy * Math.cos(rad);

      let nw = orig.width;
      let nh = orig.height;
      const aspect = orig.width / Math.max(0.001, orig.height);

      if (drag.kind === 'e' || drag.kind === 'ne' || drag.kind === 'se') nw = orig.width + ldx * 2;
      if (drag.kind === 'w' || drag.kind === 'nw' || drag.kind === 'sw') nw = orig.width - ldx * 2;
      if (drag.kind === 's' || drag.kind === 'sw' || drag.kind === 'se') nh = orig.height + ldy * 2;
      if (drag.kind === 'n' || drag.kind === 'nw' || drag.kind === 'ne') nh = orig.height - ldy * 2;

      const isCorner = drag.kind.length === 2;
      if (isCorner && !e.shiftKey) {
        const scale = Math.max(nw / orig.width, nh / orig.height);
        nw = orig.width * scale;
        nh = orig.height * scale;
      }

      nw = Math.max(0.03, Math.min(1.6, nw));
      nh = Math.max(0.03, Math.min(1.6, nh));
      if (isCorner && !e.shiftKey) {
        if (nw / Math.max(0.001, nh) > aspect) nw = nh * aspect;
        else nh = nw / aspect;
      }
      onUpdateLayer(drag.layerId, { width: nw, height: nh }, false);
    };

    const onUp = () => {
      setSnapX(false);
      setSnapY(false);
      if (drag.kind === 'group-move' && drag.groupOrig) {
        const finalPos: Record<string, { x: number; y: number }> = {};
        for (const id of Object.keys(drag.groupOrig)) {
          const l = layers.find((x) => x.id === id);
          if (l) finalPos[id] = { x: l.x, y: l.y };
        }
        onMoveSelectedLayers(finalPos, true);
      } else {
        const l = layers.find((x) => x.id === drag.layerId);
        if (l) {
          onUpdateLayer(
            l.id,
            { x: l.x, y: l.y, width: l.width, height: l.height, rotation: l.rotation },
            true
          );
        }
      }
      setDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, layers, onUpdateLayer, onMoveSelectedLayers]);

  return (
    <main
      ref={containerRef}
      className={`flex-1 min-w-0 canvas-backdrop relative flex items-center justify-center overflow-hidden select-none ${
        isDragOver ? 'ring-2 ring-inset ring-amber-400' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f && f.type.startsWith('image/')) onDropFile(f);
      }}
      onPointerDown={() => {
        if (editorMode === 'design') onSelectIds([]);
      }}
    >
      {/* Cutout Mode floating banner */}
      {editorMode === 'cutout' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-900 text-white rounded-full px-3.5 py-1.5 shadow-lg text-xs max-w-[calc(100%-24px)]">
          {base.locked ? (
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <Scissors className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          )}
          <span className="truncate">
            {base.locked ? t.cutoutLockedBanner : t.cutoutBanner}
          </span>
        </div>
      )}

      {/* Scaled whiteboard stage */}
      <div
        className={`relative shadow-lg border border-slate-200 rounded-xl overflow-hidden bg-white ${
          editorMode === 'cutout'
            ? base.locked
              ? 'cursor-not-allowed'
              : 'cursor-none'
            : ''
        }`}
        style={{
          width: `min(calc(100% - 48px), calc(100vh - 116px), 680px)`,
          aspectRatio: '1 / 1',
          transform: `scale(${zoom})`,
          transformOrigin: 'center center',
        }}
        onPointerMove={(e) => {
          const { u, v } = toNorm(e.clientX, e.clientY);
          if (editorMode === 'cutout') {
            if (base.locked) {
              setHoverPos(null);
              return;
            }
            setHoverPos({ u, v });
            const st = paintingRef.current;
            if (st) {
              const last = st.points[st.points.length - 1];
              if (!last || Math.hypot(u - last[0], v - last[1]) >= 0.004) {
                const updated: CutoutStroke = {
                  ...st,
                  points: [...st.points, [u, v]],
                };
                paintingRef.current = updated;
                onUpdateCutoutStrokesLive([...cutout.strokes.slice(0, -1), updated]);
              }
            }
          }
        }}
        onPointerLeave={() => {
          setHoverPos(null);
          if (paintingRef.current) paintingRef.current = null;
        }}
        onPointerUp={() => {
          if (paintingRef.current) paintingRef.current = null;
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          const { u, v } = toNorm(e.clientX, e.clientY);
          if (editorMode === 'cutout') {
            if (base.locked) return;
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            onBeginCutoutStroke();
            const stroke: CutoutStroke = {
              mode: brush.tool,
              size: brush.size,
              symmetryX: brush.symmetryX,
              points: [[u, v]],
            };
            paintingRef.current = stroke;
            onUpdateCutoutStrokesLive([...cutout.strokes, stroke]);
            return;
          }

          const ctrlKey = e.ctrlKey || e.metaKey;
          const shiftKey = e.shiftKey;
          const hit = hitTestLayer(u, v);
          if (hit) {
            if (ctrlKey || shiftKey) {
              onSelectLayer(hit.id, { ctrlKey, shiftKey });
              return;
            }
            if (selectedIds.length > 1 && selectedSet.has(hit.id)) {
              startGroupDrag(e);
              return;
            }
            onSelectIds([hit.id]);
            if (!hit.locked) startSingleDrag('move', hit, e);
          } else {
            onSelectIds([]);
          }
        }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Single-layer interactive transform box */}
        {editorMode === 'design' && singleSelectedLayer && singleSelectedLayer.visible && (
          <div
            className={`absolute pointer-events-none ${
              singleSelectedLayer.locked ? 'opacity-70' : ''
            }`}
            style={{
              left: `${singleSelectedLayer.x * 100}%`,
              top: `${singleSelectedLayer.y * 100}%`,
              width: `${singleSelectedLayer.width * 100}%`,
              height: `${singleSelectedLayer.height * 100}%`,
              transform: `translate(-50%, -50%) rotate(${singleSelectedLayer.rotation}deg)`,
            }}
          >
            <div
              className={`absolute inset-0 border-[1.5px] pointer-events-auto ${
                singleSelectedLayer.locked
                  ? 'border-amber-500 border-dashed cursor-not-allowed'
                  : 'border-sky-500 cursor-move'
              }`}
              onPointerDown={(e) => startSingleDrag('move', singleSelectedLayer, e)}
            />

            {!singleSelectedLayer.locked && (
              <>
                <div className="absolute left-1/2 -top-7 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
                  <div
                    onPointerDown={(e) => startSingleDrag('rot', singleSelectedLayer, e)}
                    className="w-3.5 h-3.5 rounded-full bg-white border-2 border-sky-500 shadow-sm cursor-grab active:cursor-grabbing hover:scale-125 transition"
                  />
                  <div className="w-[1.5px] h-3.5 bg-sky-500" />
                </div>

                {(
                  [
                    ['nw', 'left-0 top-0 cursor-nwse-resize'],
                    ['ne', 'left-full top-0 cursor-nesw-resize'],
                    ['sw', 'left-0 top-full cursor-nesw-resize'],
                    ['se', 'left-full top-full cursor-nwse-resize'],
                  ] as Array<[HandleKind, string]>
                ).map(([kind, pos]) => (
                  <div
                    key={kind}
                    onPointerDown={(e) => startSingleDrag(kind, singleSelectedLayer, e)}
                    className={`absolute ${pos} -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-xs bg-white border-2 border-sky-500 shadow-xs pointer-events-auto hover:scale-125 transition`}
                  />
                ))}

                {(
                  [
                    ['n', 'left-1/2 top-0 w-4 h-2 cursor-ns-resize'],
                    ['s', 'left-1/2 top-full w-4 h-2 cursor-ns-resize'],
                    ['w', 'left-0 top-1/2 w-2 h-4 cursor-ew-resize'],
                    ['e', 'left-full top-1/2 w-2 h-4 cursor-ew-resize'],
                  ] as Array<[HandleKind, string]>
                ).map(([kind, pos]) => (
                  <div
                    key={kind}
                    onPointerDown={(e) => startSingleDrag(kind, singleSelectedLayer, e)}
                    className={`absolute ${pos} -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-sky-500 shadow-xs pointer-events-auto`}
                  />
                ))}
              </>
            )}
          </div>
        )}

        {/* Multi-layer individual outlines + draggable unified group box */}
        {editorMode === 'design' && groupBounds && (
          <>
            {groupBounds.layers.map((l) => (
              <div
                key={l.id}
                className={`absolute pointer-events-none border ${
                  l.locked ? 'border-amber-500 border-dashed' : 'border-sky-400/80'
                }`}
                style={{
                  left: `${l.x * 100}%`,
                  top: `${l.y * 100}%`,
                  width: `${l.width * 100}%`,
                  height: `${l.height * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${l.rotation}deg)`,
                }}
              />
            ))}
            <div
              onPointerDown={startGroupDrag}
              className="absolute border-[1.5px] border-sky-500 border-dashed bg-sky-500/5 cursor-move pointer-events-auto"
              style={{
                left: `${groupBounds.minX * 100}%`,
                top: `${groupBounds.minY * 100}%`,
                width: `${(groupBounds.maxX - groupBounds.minX) * 100}%`,
                height: `${(groupBounds.maxY - groupBounds.minY) * 100}%`,
              }}
            />
          </>
        )}

      </div>

      {/* Bottom Floating Zoom / Upload Hint Pill */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/95 backdrop-blur border border-slate-200 rounded-full px-3 py-1 shadow-xs text-[11px] text-slate-500 whitespace-nowrap max-w-[calc(100%-24px)]">
        <span className="hidden lg:inline">{t.uploadHint}</span>
        <span className="hidden lg:inline w-px h-3 bg-slate-200" />
        <button
          onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
          className="px-1.5 hover:text-slate-900 cursor-pointer"
        >
          −
        </button>
        <span className="font-mono w-10 text-center text-slate-700">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(2.0, +(z + 0.15).toFixed(2)))}
          className="px-1.5 hover:text-slate-900 cursor-pointer"
        >
          +
        </button>
        <button
          onClick={() => setZoom(1)}
          className="p-0.5 hover:text-slate-900 cursor-pointer"
          title={t.zoomFit}
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>
    </main>
  );
}
