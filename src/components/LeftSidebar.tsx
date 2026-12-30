import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Layers,
  Lock,
  Paintbrush,
  Pencil,
  Scissors,
  Sparkles,
  SplitSquareHorizontal,
  Trash2,
  Type,
  Unlock,
  X,
} from 'lucide-react';
import {
  DECAL_PRESETS,
  decalToDataUrl,
  type DecalCategory,
  type DecalPreset,
} from '../data/decalPresets';
import { VANILLA_DECALS, type VanillaDecal } from '../data/vanillaDecals';
import { CAPE_BELL_POLYGON } from '../data/capeSilhouette';
import {
  CUTOUT_PRESETS,
  polygonToSvgPointsAttr,
  renderCutoutMaskCanvas,
} from '../data/cutoutPresets';
import { loadCachedImage } from '../engine/canvasRenderer';
import type { HemType } from '../data/capes';
import type {
  BaseLayer,
  CutoutBrushSettings,
  CutoutPresetId,
  CutoutState,
  EditorMode,
  Layer,
  Locale,
} from '../types/editor';
import type { Translations } from '../i18n/translations';

const BELL_SVG_POINTS = polygonToSvgPointsAttr(
  CAPE_BELL_POLYGON.map(([u, v]) => [u * 100, v * 100])
);

function CurrentCutoutMiniPreview({
  cutout,
  hemType,
  vanillaMask,
}: {
  cutout: CutoutState;
  hemType: HemType;
  vanillaMask: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maskTick, setMaskTick] = useState(0);

  useEffect(() => {
    let alive = true;
    const tasks: Array<Promise<unknown>> = [];
    if (cutout.preset === 'vanilla' && vanillaMask) {
      tasks.push(loadCachedImage(vanillaMask).catch(() => {}));
    }
    if (cutout.customMaskSrc) {
      tasks.push(loadCachedImage(cutout.customMaskSrc).catch(() => {}));
    }
    if (tasks.length > 0) {
      Promise.all(tasks).then(() => {
        if (alive) setMaskTick((v) => v + 1);
      });
    }
    return () => {
      alive = false;
    };
  }, [cutout.preset, cutout.customMaskSrc, vanillaMask]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);

    // Light gray full bell background silhouette
    ctx.beginPath();
    CAPE_BELL_POLYGON.forEach(([u, v], i) => {
      const px = u * size;
      const py = v * size;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Render live cutout mask (including hand-painted brush strokes!) and tint slate-900
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    renderCutoutMaskCanvas(off, cutout, hemType, size, false, vanillaMask);
    const octx = off.getContext('2d');
    if (octx) {
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#0f172a';
      octx.fillRect(0, 0, size, size);
      octx.globalCompositeOperation = 'source-over';
      ctx.drawImage(off, 0, 0, size, size);
    }
  }, [cutout, hemType, vanillaMask, maskTick]);

  return (
    <canvas
      ref={canvasRef}
      width={96}
      height={96}
      className="w-12 h-12 shrink-0"
    />
  );
}

interface LeftSidebarProps {
  t: Translations;
  locale: Locale;
  hemType: HemType;
  vanillaMask: string | null;
  editorMode: EditorMode;
  onEditorModeChange: (mode: EditorMode) => void;
  cutout: CutoutState;
  brush: CutoutBrushSettings;
  onSelectCutoutPreset: (preset: CutoutPresetId) => void;
  onBrushChange: (patch: Partial<CutoutBrushSettings>) => void;
  base: BaseLayer;
  layers: Layer[];
  selectedIds: string[];
  onSelectLayer: (id: string, opts: { ctrlKey: boolean; shiftKey: boolean }) => void;
  onSelectBase: () => void;
  onToggleBaseLock: () => void;
  onUploadFile: (file: File) => void;
  onAddText: () => void;
  onAddDecal: (preset: DecalPreset) => void;
  onAddVanillaDecal: (decal: VanillaDecal) => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onMirrorDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveOrder: (id: string, dir: 'up' | 'down') => void;
  onReorderLayer: (sourceId: string, targetId: string, position: 'above' | 'below') => void;
}

export function LeftSidebar({
  t,
  locale,
  hemType,
  vanillaMask,
  editorMode,
  onEditorModeChange,
  cutout,
  brush,
  onSelectCutoutPreset,
  onBrushChange,
  base,
  layers,
  selectedIds,
  onSelectLayer,
  onSelectBase,
  onToggleBaseLock,
  onUploadFile,
  onAddText,
  onAddDecal,
  onAddVanillaDecal,
  onToggleVisible,
  onToggleLock,
  onRenameLayer,
  onDuplicate,
  onMirrorDuplicate,
  onDelete,
  onMoveOrder,
  onReorderLayer,
}: LeftSidebarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [decalOpen, setDecalOpen] = useState(false);
  const [decalTab, setDecalTab] = useState<'vanilla' | 'vector'>('vanilla');
  const [vectorCat, setVectorCat] = useState<'all' | DecalCategory>('all');

  // Strict 6-dot handle drag-and-drop reorder state
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{ id: string; pos: 'above' | 'below' } | null>(null);

  // Inline layer rename state (double-click name or click pencil icon)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  const cancellingRef = useRef(false);

  useEffect(() => {
    if (editingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (!editingId) return;
    const target = layers.find((l) => l.id === editingId);
    if (!target || target.locked) {
      setEditingId(null);
    }
  }, [layers, editingId]);

  const startRename = (layer: Layer) => {
    if (layer.locked) return;
    cancellingRef.current = false;
    setEditingId(layer.id);
    setEditingName(layer.name);
  };

  const commitRename = () => {
    if (cancellingRef.current || !editingId) return;
    const trimmed = editingName.trim();
    if (trimmed) onRenameLayer(editingId, trimmed);
    setEditingId(null);
  };

  const cancelRename = () => {
    cancellingRef.current = true;
    setEditingId(null);
  };

  const displayLayers = [...layers].reverse();
  const isBaseSelected = selectedIds.length === 0;
  const selectedSet = new Set(selectedIds);

  const renderSilhouetteThumb = (presetId: CutoutPresetId, active: boolean, sizeClass: string) => {
    const p = CUTOUT_PRESETS.find((x) => x.id === presetId);
    const polys = p ? p.getPreviewPolygons(hemType) : [];
    if (presetId === 'vanilla' && vanillaMask) {
      return (
        <div className={`relative ${sizeClass} shrink-0`}>
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <polygon
              points={BELL_SVG_POINTS}
              fill="#e2e8f0"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
          </svg>
          <img
            src={vanillaMask}
            alt=""
            className="absolute inset-0 w-full h-full object-contain brightness-0 opacity-85"
          />
        </div>
      );
    }
    return (
      <svg viewBox="0 0 100 100" className={`${sizeClass} shrink-0`}>
        <polygon
          points={BELL_SVG_POINTS}
          fill="#e2e8f0"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        {polys.map((poly, idx) => (
          <polygon
            key={idx}
            points={polygonToSvgPointsAttr(poly)}
            fill={active ? '#0f172a' : '#334155'}
          />
        ))}
      </svg>
    );
  };

  return (
    <aside className="w-[262px] shrink-0 bg-white border-r border-slate-200 flex flex-col min-h-0 relative z-20">
      {/* Top 2-Tab Mode Switch */}
      <div className="p-2 border-b border-slate-200 shrink-0">
        <div className="grid grid-cols-2 gap-1 bg-slate-100 rounded-lg p-0.5 border border-slate-200">
          <button
            onClick={() => onEditorModeChange('design')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              editorMode === 'design'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.tabDesign}</span>
          </button>
          <button
            onClick={() => {
              setDecalOpen(false);
              onEditorModeChange('cutout');
            }}
            className={`relative flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              editorMode === 'cutout'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>{t.tabCutout}</span>
            {(cutout.preset !== 'full' || cutout.strokes.length > 0) && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {editorMode === 'cutout' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-4 min-h-0">
          {/* Single read-only live Current Cutout card (NO create/duplicate/delete!) */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-0.5">
              {t.cutoutCurrentTitle}
            </div>
            {(() => {
              const basePreset = CUTOUT_PRESETS.find((x) => x.id === cutout.preset);
              const baseLabel = basePreset
                ? locale === 'zh'
                  ? basePreset.nameZh
                  : basePreset.nameEn
                : cutout.preset;
              const isCustomBrushed = cutout.strokes.length > 0;
              return (
                <div className="rounded-xl border border-slate-900 bg-slate-900/5 p-2.5 flex items-center gap-2.5">
                  <CurrentCutoutMiniPreview
                    cutout={cutout}
                    hemType={hemType}
                    vanillaMask={vanillaMask}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {t.cutoutCurrentTitle}
                      </span>
                      {base.locked && (
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {t.cutoutCurrentBasePrefix}
                      {baseLabel}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span
                        className={`inline-block text-[10px] px-1.5 py-px rounded font-medium ${
                          isCustomBrushed
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {isCustomBrushed ? t.cutoutManualBadge : t.cutoutOriginalShape}
                      </span>
                      {base.locked && (
                        <span className="inline-block text-[10px] px-1.5 py-px rounded bg-amber-100 text-amber-800 font-medium">
                          {t.baseLockedTag}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            {base.locked && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-amber-900">
                <span className="truncate">{t.cutoutLockedNotice}</span>
                <button
                  onClick={onToggleBaseLock}
                  className="px-2 py-0.5 rounded bg-amber-200 hover:bg-amber-300 text-amber-950 font-semibold shrink-0 cursor-pointer transition"
                >
                  {t.unlockLayer}
                </button>
              </div>
            )}
          </div>

          <div
            className={`space-y-4 ${
              base.locked ? 'pointer-events-none opacity-50 select-none' : ''
            }`}
          >
            {/* Shape Presets Grid (1-click starter templates, never highlighted as active!) */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-0.5">
                {t.cutoutPresetsTitle}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CUTOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    disabled={base.locked}
                    onClick={() => onSelectCutoutPreset(preset.id)}
                    title={locale === 'zh' ? preset.descZh : preset.descEn}
                    className="rounded-lg border border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 active:scale-[0.98] p-2 flex flex-col items-center gap-1.5 transition cursor-pointer"
                  >
                    {renderSilhouetteThumb(preset.id, false, 'w-11 h-11')}
                    <span className="text-[11px] font-medium text-slate-800 truncate w-full text-center">
                      {locale === 'zh' ? preset.nameZh : preset.nameEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Brush Controls (applies directly to current cutout) */}
            <div className="border-t border-slate-200 pt-3.5 space-y-3">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-0.5">
                {t.cutoutBrushTitle}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  disabled={base.locked}
                  onClick={() => onBrushChange({ tool: 'erase' })}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                    brush.tool === 'erase'
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{t.brushErase}</span>
                </button>
                <button
                  disabled={base.locked}
                  onClick={() => onBrushChange({ tool: 'restore' })}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                    brush.tool === 'restore'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>{t.brushRestore}</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-600 font-medium">{t.brushSize}</span>
                  <span className="font-mono text-slate-500">
                    {Math.round(brush.size * 720)} px
                  </span>
                </div>
                <input
                  type="range"
                  disabled={base.locked}
                  min={0.02}
                  max={0.16}
                  step={0.005}
                  value={brush.size}
                  onChange={(e) => onBrushChange({ size: Number(e.target.value) })}
                  className="studio-slider"
                />
              </div>

              <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 cursor-pointer select-none">
                <span className="text-[11.5px] font-medium text-slate-700">
                  {t.brushSymmetry}
                </span>
                <input
                  type="checkbox"
                  disabled={base.locked}
                  checked={brush.symmetryX}
                  onChange={(e) => onBrushChange({ symmetryX: e.target.checked })}
                  className="w-3.5 h-3.5 accent-slate-900 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Add Content — clean 3-button row */}
          <div className="p-3 border-b border-slate-200 shrink-0">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 px-0.5">
              {t.toolsHeading}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-[11px] font-medium text-slate-700 transition cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="truncate w-full text-center">{t.uploadImage}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadFile(f);
                  e.target.value = '';
                }}
              />

              <button
                onClick={onAddText}
                className="flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-[11px] font-medium text-slate-700 transition cursor-pointer"
              >
                <Type className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="truncate w-full text-center">{t.addText}</span>
              </button>

              <button
                onClick={() => setDecalOpen((v) => !v)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                  decalOpen
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate w-full text-center">{t.addDecal}</span>
              </button>
            </div>
          </div>

          {/* Spacious 2-tab Decal Picker Popover */}
          {decalOpen && (
            <div className="absolute left-[270px] top-3 w-[388px] bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-slate-900">
                  {t.decalPickerTitle}
                </span>
                <button
                  onClick={() => setDecalOpen(false)}
                  className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5 mb-2.5 border border-slate-200">
                <button
                  onClick={() => setDecalTab('vanilla')}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                    decalTab === 'vanilla'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.decalTabVanilla} ({VANILLA_DECALS.length})
                </button>
                <button
                  onClick={() => setDecalTab('vector')}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                    decalTab === 'vector'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.decalTabVector} ({DECAL_PRESETS.length})
                </button>
              </div>

              {decalTab === 'vanilla' ? (
                <div className="grid grid-cols-5 gap-1.5 max-h-[420px] overflow-y-auto pr-1">
                  {VANILLA_DECALS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        onAddVanillaDecal(d);
                        setDecalOpen(false);
                      }}
                      className="aspect-square rounded-lg border border-slate-200 bg-slate-600/85 hover:border-amber-400 hover:ring-2 hover:ring-amber-200 p-1.5 flex items-center justify-center transition cursor-pointer group"
                      title={locale === 'zh' ? d.sheetCn : d.sheet}
                    >
                      <img
                        src={d.src}
                        loading="lazy"
                        alt={d.id}
                        className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {(
                      [
                        ['all', t.vectorCatAll],
                        ['basic', t.vectorCatBasic],
                        ['tactical', t.vectorCatTactical],
                        ['celestial', t.vectorCatCelestial],
                        ['decor', t.vectorCatDecor],
                      ] as Array<['all' | DecalCategory, string]>
                    ).map(([catId, label]) => (
                      <button
                        key={catId}
                        type="button"
                        onClick={() => setVectorCat(catId)}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-medium whitespace-nowrap transition cursor-pointer ${
                          vectorCat === catId
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 max-h-[380px] overflow-y-auto pr-1">
                    {(vectorCat === 'all'
                      ? DECAL_PRESETS
                      : DECAL_PRESETS.filter((p) => p.category === vectorCat)
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => {
                          onAddDecal(preset);
                          setDecalOpen(false);
                        }}
                        className="aspect-square rounded-lg border border-slate-100 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 p-2 flex items-center justify-center transition cursor-pointer group"
                        title={locale === 'zh' ? preset.nameZh : preset.nameEn}
                      >
                        <img
                          src={decalToDataUrl(preset, '#1e293b')}
                          alt={locale === 'zh' ? preset.nameZh : preset.nameEn}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Clean PS-Style Layer Stack: Ctrl/Shift select, STRICT 6-dot handle drag reorder */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-3.5 pt-3 pb-2 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5" />
                <span>{t.layersHeading}</span>
              </div>
              <span className="text-[11px] text-slate-400">{layers.length + 1}</span>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1.5 select-none">
              {displayLayers.length === 0 && (
                <div className="text-center text-[11.5px] text-slate-400 px-3 py-5 leading-relaxed border border-dashed border-slate-200 rounded-xl mx-0.5">
                  {t.layerEmpty}
                </div>
              )}

              {displayLayers.map((layer, displayIdx) => {
                const isSelected = selectedSet.has(layer.id);
                const isSingleSelected = selectedIds.length === 1 && selectedIds[0] === layer.id;
                const origIdx = layers.length - 1 - displayIdx;
                const canUp = origIdx < layers.length - 1;
                const canDown = origIdx > 0;
                const isDropAbove = dropHint?.id === layer.id && dropHint.pos === 'above';
                const isDropBelow = dropHint?.id === layer.id && dropHint.pos === 'below';

                return (
                  <div
                    key={layer.id}
                    data-layer-card="true"
                    onDragOver={(e) => {
                      if (!dragId || dragId === layer.id) return;
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const pos = e.clientY - rect.top < rect.height / 2 ? 'above' : 'below';
                      if (dropHint?.id !== layer.id || dropHint?.pos !== pos) {
                        setDropHint({ id: layer.id, pos });
                      }
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        setDropHint((cur) => (cur?.id === layer.id ? null : cur));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src = dragId || e.dataTransfer.getData('text/plain');
                      if (src && src !== layer.id) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const pos = e.clientY - rect.top < rect.height / 2 ? 'above' : 'below';
                        onReorderLayer(src, layer.id, pos);
                      }
                      setDragId(null);
                      setDropHint(null);
                    }}
                    onClick={(e) =>
                      onSelectLayer(layer.id, {
                        ctrlKey: e.ctrlKey || e.metaKey,
                        shiftKey: e.shiftKey,
                      })
                    }
                    className={`rounded-lg border p-2 transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900/5 border-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    } ${!layer.visible ? 'opacity-55' : ''} ${
                      dragId === layer.id ? 'opacity-40' : ''
                    } ${isDropAbove ? 'border-t-2 border-t-sky-500' : ''} ${
                      isDropBelow ? 'border-b-2 border-b-sky-500' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {/* ALWAYS draggable 6-dot handle (locked layers can still be reordered!) */}
                      <span
                        draggable={true}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDragId(layer.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', layer.id);
                          const cardEl = e.currentTarget.closest(
                            '[data-layer-card]'
                          ) as HTMLElement | null;
                          if (cardEl && e.dataTransfer.setDragImage) {
                            e.dataTransfer.setDragImage(cardEl, 20, 24);
                          }
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setDropHint(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="shrink-0 flex items-center p-1 -ml-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-grab active:cursor-grabbing"
                        title={t.dragReorderTip}
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>

                      <div className="w-8 h-8 rounded-md border border-slate-200 bg-slate-500/20 shrink-0 flex items-center justify-center overflow-hidden">
                        {layer.type === 'image' ? (
                          <img
                            src={layer.src}
                            draggable={false}
                            alt=""
                            className="w-full h-full object-contain pointer-events-none"
                          />
                        ) : layer.type === 'text' ? (
                          <Type className="w-4 h-4 text-slate-600" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-amber-600" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {editingId === layer.id ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            maxLength={40}
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                commitRename();
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                cancelRename();
                              }
                            }}
                            className="w-full text-xs font-medium text-slate-900 bg-white border border-slate-900 rounded px-1.5 py-0.5 outline-none focus:ring-2 focus:ring-slate-900/15 select-text"
                          />
                        ) : (
                          <div
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              startRename(layer);
                            }}
                            title={layer.locked ? layer.name : `${layer.name} (${t.renameLayerTip})`}
                            className="text-xs font-medium text-slate-800 truncate"
                          >
                            {layer.name}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`text-[10px] px-1.5 py-px rounded font-medium ${
                              layer.material.mode === 'foil'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {layer.material.mode === 'foil' ? t.modeMetal : t.modeOriginal}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {Math.round(layer.material.opacity * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Amber lock badge placed cleanly next to Eye icon */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        {layer.locked && (
                          <span
                            className="p-1 text-amber-600"
                            title={t.lockedBannerLayer}
                          >
                            <Lock className="w-3 h-3" />
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleVisible(layer.id);
                          }}
                          className="p-1 rounded hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                          title={t.hideLayer}
                        >
                          {layer.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Action toolbar: strictly visible ONLY when single-selected */}
                    <div
                      className={`items-center justify-end gap-0.5 mt-1.5 pt-1.5 border-t border-slate-200/70 ${
                        isSingleSelected ? 'flex' : 'hidden'
                      }`}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveOrder(layer.id, 'up');
                        }}
                        disabled={!canUp}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title={t.moveUp}
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveOrder(layer.id, 'down');
                        }}
                        disabled={!canDown}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title={t.moveDown}
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(layer);
                        }}
                        disabled={layer.locked}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title={layer.locked ? t.lockedBannerLayer : t.renameLayer}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLock(layer.id);
                        }}
                        className={`p-1 rounded cursor-pointer transition ${
                          layer.locked
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'hover:bg-slate-200/70 text-slate-500'
                        }`}
                        title={layer.locked ? t.unlockLayer : t.lockLayer}
                      >
                        {layer.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicate(layer.id);
                        }}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                        title={t.duplicateLayer}
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onMirrorDuplicate(layer.id);
                        }}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                        title={t.mirrorDuplicateLayer}
                      >
                        <SplitSquareHorizontal className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(layer.id);
                        }}
                        disabled={layer.locked}
                        className="p-1 rounded hover:bg-red-100 text-slate-500 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-500 cursor-pointer"
                        title={layer.locked ? t.lockedBannerLayer : t.deleteLayer}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Fixed Bottom Dock: Non-deletable Cape Base Layer (with click-only Lock/Unlock toolbar!) */}
      <div className="shrink-0 p-2 border-t border-slate-200 bg-slate-50/80">
        <div
          onClick={onSelectBase}
          className={`w-full rounded-lg border p-2 transition cursor-pointer ${
            isBaseSelected
              ? 'bg-slate-900/5 border-slate-900'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-md border border-slate-300 shrink-0 shadow-inner"
              style={{ backgroundColor: base.color }}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-slate-800 truncate">
                {t.baseLayerName}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="text-[10px] px-1.5 py-px rounded bg-slate-200/70 text-slate-600 font-medium">
                  {t.basePinnedTag}
                </span>
                {base.locked && (
                  <span className="text-[10px] px-1.5 py-px rounded bg-amber-100 text-amber-800 font-medium">
                    {t.baseLockedTag}
                  </span>
                )}
              </div>
            </div>
            {base.locked && (
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mr-1" />
            )}
          </div>

          {isBaseSelected && (
            <div className="mt-1.5 pt-1.5 border-t border-slate-200/70 flex items-center justify-end gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBaseLock();
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium transition cursor-pointer ${
                  base.locked
                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {base.locked ? (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>{t.unlockBase}</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3 h-3" />
                    <span>{t.lockBase}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
