import { useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlertTriangle,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  Maximize,
  RotateCcw,
  SplitSquareHorizontal,
} from 'lucide-react';
import {
  DEFAULT_BASE_COLOR,
  DEFAULT_CLOTH_MATERIAL,
  MATERIAL_PRESETS,
  type BaseLayer,
  type CutoutShape,
  type Layer,
  type Locale,
  type MaterialSettings,
} from '../types/editor';
import type { CapeDefinition } from '../data/capes';
import { DEFAULT_TEXT_FONT } from '../data/fonts';
import type { Translations } from '../i18n/translations';
import { collectPbrSlots } from '../engine/canvasRenderer';
import { CapePreview3D } from './CapePreview3D';
import { ColorPicker } from './ColorPicker';
import { FontPicker } from './FontPicker';
import { HelpTooltip } from './HelpTooltip';

interface RightInspectorProps {
  t: Translations;
  locale: Locale;
  cape: CapeDefinition;
  cutout: CutoutShape;
  base: BaseLayer;
  layers: Layer[];
  selectedIds: string[];
  onUpdateBase: (patch: Partial<BaseLayer>) => void;
  onUpdateBaseMaterial: (patch: Partial<MaterialSettings>) => void;
  onToggleBaseLock: () => void;
  onUpdateLayer: (id: string, patch: Partial<Layer>, commit?: boolean) => void;
  onUpdateLayerMaterial: (id: string, patch: Partial<MaterialSettings>) => void;
  onToggleLayerLock: (id: string) => void;
  onMirrorDuplicate: (id: string) => void;
  onFitSafeZone: (id: string) => void;
}

export function RightInspector({
  t,
  locale,
  cape,
  cutout,
  base,
  layers,
  selectedIds,
  onUpdateBase,
  onUpdateBaseMaterial,
  onToggleBaseLock,
  onUpdateLayer,
  onUpdateLayerMaterial,
  onToggleLayerLock,
  onMirrorDuplicate,
  onFitSafeZone,
}: RightInspectorProps) {
  const [previewH, setPreviewH] = useState(320);
  const [expanded3d, setExpanded3d] = useState(false);
  const splitStartRef = useRef<{ y: number; h: number } | null>(null);

  const isMulti = selectedIds.length > 1;
  const selectedLayer =
    selectedIds.length === 1 ? layers.find((l) => l.id === selectedIds[0]) ?? null : null;
  const isLocked = selectedLayer ? selectedLayer.locked : base.locked;

  const { rows: pbrRows } = collectPbrSlots(base, layers);
  const activeMat = selectedLayer ? selectedLayer.material : base.material;

  const applyMatPatch = (patch: Partial<MaterialSettings>) => {
    if (isLocked) return;
    if (selectedLayer) onUpdateLayerMaterial(selectedLayer.id, patch);
    else {
      onUpdateBaseMaterial(patch);
      if (patch.color) onUpdateBase({ color: patch.color });
    }
  };

  const defaults = selectedLayer
    ? activeMat.mode === 'foil'
      ? { color: '#f2c25c', glossiness: 0.9, metallic: 1.0, clearcoat: 1.0, smoothness: 1.0, opacity: 1.0 }
      : { color: '#1e293b', glossiness: 0.16, metallic: 0.0, clearcoat: 0.0, smoothness: 0.35, opacity: 1.0 }
    : {
        color: DEFAULT_BASE_COLOR,
        glossiness: DEFAULT_CLOTH_MATERIAL.glossiness,
        metallic: DEFAULT_CLOTH_MATERIAL.metallic,
        clearcoat: DEFAULT_CLOTH_MATERIAL.clearcoat,
        smoothness: DEFAULT_CLOTH_MATERIAL.smoothness,
        opacity: 1.0,
      };

  const surfacePresets = MATERIAL_PRESETS.filter((p) => p.group === 'surface');
  const metalPresets = MATERIAL_PRESETS.filter((p) => p.group === 'metal');

  const onSplitterDown = (e: React.PointerEvent) => {
    e.preventDefault();
    splitStartRef.current = { y: e.clientY, h: previewH };
    const onMove = (ev: PointerEvent) => {
      if (!splitStartRef.current) return;
      const next = splitStartRef.current.h + (ev.clientY - splitStartRef.current.y);
      setPreviewH(Math.max(200, Math.min(540, next)));
    };
    const onUp = () => {
      splitStartRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <aside className="w-[368px] xl:w-[408px] shrink-0 bg-white border-l border-slate-200 flex flex-col min-h-0">
      <CapePreview3D
        t={t}
        hemType={cape.hemType}
        vanillaMask={cape.vanillaMask}
        cutout={cutout}
        base={base}
        layers={layers}
        height={previewH}
        expanded={expanded3d}
        onToggleExpand={() => setExpanded3d((v) => !v)}
      />

      {!expanded3d && (
        <div
          onPointerDown={onSplitterDown}
          className="h-1.5 shrink-0 bg-slate-100 hover:bg-sky-200 border-y border-slate-200 cursor-row-resize flex items-center justify-center transition"
          title={t.resizePreviewTip}
        >
          <span className="w-8 h-0.5 rounded-full bg-slate-400/70" />
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {cape.sharedLutCapes.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold mb-0.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <span>{t.sharedWarningTitle}</span>
            </div>
            <p className="text-amber-800/90 leading-relaxed">
              {t.sharedWarningDesc}{' '}
              <span className="font-medium">
                {cape.sharedLutCapes
                  .map((s) => (locale === 'zh' ? s.cn : s.en))
                  .join('、')}
              </span>
            </p>
          </div>
        )}

        {/* Minimal Multi-Selection State (keyboard shortcuts only — no extra buttons!) */}
        {isMulti ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                {t.multiSelectedCount.replace('{n}', String(selectedIds.length))}
              </h3>
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-medium text-slate-600">
                <span>
                  {t.materialsCount}: {pbrRows.length}/4
                </span>
                <HelpTooltip text={t.tipMaterials} />
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600 bg-sky-50/70 border border-sky-200/80 rounded-lg px-3 py-2.5">
              {t.multiSelectShortcutHint}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                {selectedLayer ? t.inspectorLayer : t.inspectorBase}
              </h3>
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-medium text-slate-600">
                <span>
                  {t.materialsCount}: {pbrRows.length}/4
                </span>
                <HelpTooltip text={t.tipMaterials} />
              </div>
            </div>

            {/* Strict Lock Notice Banner with inline Unlock */}
            {isLocked && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] text-amber-900">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span className="truncate">
                    {selectedLayer ? t.lockedBannerLayer : t.lockedBannerBase}
                  </span>
                </div>
                <button
                  onClick={() =>
                    selectedLayer ? onToggleLayerLock(selectedLayer.id) : onToggleBaseLock()
                  }
                  className="px-2 py-0.5 rounded bg-amber-200 hover:bg-amber-300 text-amber-950 font-semibold shrink-0 cursor-pointer transition"
                >
                  {selectedLayer ? t.unlockLayer : t.unlockBase}
                </button>
              </div>
            )}

            {/* Locked Controls Wrapper: prevents all parameter edits while locked */}
            <div
              className={`space-y-4 ${
                isLocked ? 'pointer-events-none opacity-50 select-none' : ''
              }`}
            >
              {/* Layer Transform & Text Controls */}
              {selectedLayer && (
                <div className="space-y-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                      {t.transformHeading}
                    </div>
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      <IconBtn
                        title={t.centerH}
                        onClick={() => onUpdateLayer(selectedLayer.id, { x: 0.5 }, true)}
                      >
                        <AlignCenterHorizontal className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn
                        title={t.centerV}
                        onClick={() => onUpdateLayer(selectedLayer.id, { y: 0.5 }, true)}
                      >
                        <AlignCenterVertical className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn title={t.fitSafe} onClick={() => onFitSafeZone(selectedLayer.id)}>
                        <Maximize className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn
                        title={t.flipH}
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX }, true)
                        }
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn
                        title={t.flipV}
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, { flipY: !selectedLayer.flipY }, true)
                        }
                      >
                        <FlipVertical2 className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn
                        title={t.mirrorDuplicateLayer}
                        onClick={() => onMirrorDuplicate(selectedLayer.id)}
                      >
                        <SplitSquareHorizontal className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn
                        title={t.reset}
                        onClick={() =>
                          onUpdateLayer(
                            selectedLayer.id,
                            { rotation: 0, flipX: false, flipY: false },
                            true
                          )
                        }
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </IconBtn>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <NumField
                        label="X"
                        value={Math.round(selectedLayer.x * 100)}
                        suffix="%"
                        disabled={isLocked}
                        onChange={(v) => onUpdateLayer(selectedLayer.id, { x: v / 100 }, true)}
                      />
                      <NumField
                        label="Y"
                        value={Math.round(selectedLayer.y * 100)}
                        suffix="%"
                        disabled={isLocked}
                        onChange={(v) => onUpdateLayer(selectedLayer.id, { y: v / 100 }, true)}
                      />
                      <NumField
                        label="W"
                        value={Math.round(selectedLayer.width * 100)}
                        suffix="%"
                        disabled={isLocked}
                        onChange={(v) =>
                          onUpdateLayer(selectedLayer.id, { width: Math.max(0.03, v / 100) }, true)
                        }
                      />
                      <NumField
                        label="H"
                        value={Math.round(selectedLayer.height * 100)}
                        suffix="%"
                        disabled={isLocked}
                        onChange={(v) =>
                          onUpdateLayer(selectedLayer.id, { height: Math.max(0.03, v / 100) }, true)
                        }
                      />
                    </div>
                    <div className="mt-2">
                      <SliderRow
                        label={t.rotation}
                        value={selectedLayer.rotation}
                        min={-180}
                        max={180}
                        step={1}
                        display={`${selectedLayer.rotation}°`}
                        resetTitle={t.resetParam}
                        disabled={isLocked}
                        onReset={() => onUpdateLayer(selectedLayer.id, { rotation: 0 }, true)}
                        onChange={(v) => onUpdateLayer(selectedLayer.id, { rotation: v }, false)}
                      />
                    </div>
                  </div>

                  {selectedLayer.type === 'text' && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100">
                      <label className="block text-[11px] font-medium text-slate-500">
                        {t.textContent}
                        <textarea
                          rows={2}
                          disabled={isLocked}
                          value={selectedLayer.text}
                          onChange={(e) =>
                            onUpdateLayer(
                              selectedLayer.id,
                              {
                                text: e.target.value,
                                name: e.target.value.slice(0, 18) || t.layerText,
                              },
                              false
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 px-2.5 py-1.5 text-xs outline-none resize-none"
                        />
                      </label>

                      {/* Font family with individual Reset */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-600 font-medium">{t.fontFamily}</span>
                          <button
                            disabled={isLocked}
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, { fontFamily: DEFAULT_TEXT_FONT }, true)
                            }
                            title={t.resetParam}
                            className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                        <FontPicker
                          t={t}
                          locale={locale}
                          disabled={isLocked}
                          value={selectedLayer.fontFamily}
                          onChange={(fontFamily) =>
                            onUpdateLayer(selectedLayer.id, { fontFamily }, true)
                          }
                        />
                      </div>

                      {/* Font weight segmented buttons with individual Reset */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-600 font-medium">{t.fontWeight}</span>
                          <button
                            disabled={isLocked}
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, { fontWeight: 700 }, true)
                            }
                            title={t.resetParam}
                            className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                          {(
                            [
                              [400, t.weightNormal],
                              [700, t.weightBold],
                              [900, t.weightBlack],
                            ] as const
                          ).map(([wVal, wLabel]) => (
                            <button
                              key={wVal}
                              type="button"
                              disabled={isLocked}
                              onClick={() =>
                                onUpdateLayer(selectedLayer.id, { fontWeight: wVal }, true)
                              }
                              className={`py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                                selectedLayer.fontWeight === wVal
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {wLabel}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Stroke Color pure-React picker with individual Reset */}
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-600">
                          {t.strokeColor}
                        </span>
                        <div className="flex items-center gap-2">
                          <ColorPicker
                            size="sm"
                            disabled={isLocked}
                            value={selectedLayer.strokeColor}
                            onChange={(hex) =>
                              onUpdateLayer(selectedLayer.id, { strokeColor: hex }, false)
                            }
                          />
                          <span className="text-[11px] font-mono text-slate-500 uppercase w-[58px] text-right">
                            {selectedLayer.strokeColor}
                          </span>
                          <button
                            disabled={isLocked}
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, { strokeColor: '#0f172a' }, true)
                            }
                            title={t.resetParam}
                            className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Stroke Width slider with individual Reset */}
                      <SliderRow
                        label={t.strokeWidth}
                        value={selectedLayer.strokeWidth}
                        min={0}
                        max={20}
                        step={1}
                        display={`${selectedLayer.strokeWidth}px`}
                        resetTitle={t.resetParam}
                        disabled={isLocked}
                        onReset={() => onUpdateLayer(selectedLayer.id, { strokeWidth: 0 }, true)}
                        onChange={(v) =>
                          onUpdateLayer(selectedLayer.id, { strokeWidth: v }, false)
                        }
                      />

                      {/* Letter Spacing slider with individual Reset */}
                      <SliderRow
                        label={t.letterSpacing}
                        value={selectedLayer.letterSpacing}
                        min={-4}
                        max={24}
                        step={1}
                        display={`${selectedLayer.letterSpacing}px`}
                        resetTitle={t.resetParam}
                        disabled={isLocked}
                        onReset={() => onUpdateLayer(selectedLayer.id, { letterSpacing: 3 }, true)}
                        onChange={(v) =>
                          onUpdateLayer(selectedLayer.id, { letterSpacing: v }, false)
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Base Cloth Color Picker (pure-React popover) */}
              {!selectedLayer && (
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-medium text-slate-700">{t.fillColor}</span>
                  <div className="flex items-center gap-2">
                    <ColorPicker
                      disabled={isLocked}
                      value={base.color}
                      onChange={(hex) => {
                        onUpdateBase({ color: hex });
                        onUpdateBaseMaterial({ color: hex });
                      }}
                    />
                    <span className="text-xs font-mono text-slate-500 uppercase w-[60px] text-right">
                      {base.color}
                    </span>
                    <button
                      disabled={isLocked}
                      onClick={() => {
                        onUpdateBase({ color: DEFAULT_BASE_COLOR });
                        onUpdateBaseMaterial({ color: DEFAULT_BASE_COLOR });
                      }}
                      title={t.resetParam}
                      className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Material Section: strictly shows Surface Presets under fullcolor, Metal Presets under foil */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      {t.materialHeading}
                    </span>
                  </div>

                  <div className="flex bg-slate-100 rounded-md p-0.5 border border-slate-200">
                    <button
                      onClick={() =>
                        applyMatPatch({ mode: 'fullcolor', metallic: 0, tintEnabled: false })
                      }
                      className={`px-2 py-0.5 rounded text-[10.5px] font-medium transition cursor-pointer ${
                        activeMat.mode === 'fullcolor'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      {selectedLayer ? t.modeOriginal : t.modeCloth}
                    </button>
                    <button
                      onClick={() =>
                        applyMatPatch({
                          mode: 'foil',
                          metallic: Math.max(0.95, activeMat.metallic),
                          glossiness: Math.max(0.8, activeMat.glossiness),
                          clearcoat: Math.max(0.8, activeMat.clearcoat),
                          smoothness: 1.0,
                        })
                      }
                      className={`px-2 py-0.5 rounded text-[10.5px] font-medium transition cursor-pointer ${
                        activeMat.mode === 'foil'
                          ? 'bg-amber-400 text-slate-900 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      {t.modeMetal}
                    </button>
                  </div>
                </div>

                {/* Show ONLY Surface Finish Presets under Original Color / Cloth */}
                {activeMat.mode === 'fullcolor' ? (
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-500 mb-1.5">
                      {t.presetSurfaceTitle}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {surfacePresets.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => applyMatPatch({ ...p.settings, mode: 'fullcolor' })}
                          className="rounded-lg border border-slate-200 hover:border-slate-400 bg-white p-1.5 flex flex-col items-center gap-1 transition cursor-pointer"
                        >
                          <span
                            className="w-full h-4 rounded-sm border border-black/10"
                            style={{ background: p.swatch }}
                          />
                          <span className="text-[10.5px] font-medium text-slate-700 truncate w-full text-center">
                            {locale === 'zh' ? p.labelZh : p.labelEn}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Show ONLY Solid Metal Presets under Solid Metal */
                  <div>
                    <div className="text-[10.5px] font-medium text-amber-700/90 mb-1.5">
                      {t.presetMetalTitle}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {metalPresets.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            const patch = { ...p.settings, mode: 'foil' as const };
                            if (!selectedLayer && patch.color) {
                              onUpdateBase({ color: patch.color });
                            }
                            applyMatPatch(patch);
                          }}
                          className="rounded-lg border border-amber-200/80 hover:border-amber-400 bg-amber-50/30 p-1.5 flex flex-col items-center gap-1 transition cursor-pointer"
                        >
                          <span
                            className="w-full h-4 rounded-sm border border-black/10"
                            style={{ background: p.swatch }}
                          />
                          <span className="text-[10.5px] font-medium text-slate-700 truncate w-full text-center">
                            {locale === 'zh' ? p.labelZh : p.labelEn}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedLayer && (() => {
                  const isImageFullColor =
                    selectedLayer.type === 'image' && activeMat.mode === 'fullcolor';
                  const defaultSwatchColor =
                    selectedLayer.type === 'image'
                      ? selectedLayer.defaultColor ?? '#f2c25c'
                      : defaults.color;
                  return (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium text-slate-700">{t.fillColor}</span>
                      <div className="flex items-center gap-2">
                        <ColorPicker
                          disabled={isLocked}
                          value={activeMat.color}
                          onChange={(hex) =>
                            isImageFullColor
                              ? applyMatPatch({ color: hex, tintEnabled: true })
                              : applyMatPatch({ color: hex })
                          }
                        />
                        <span className="text-xs font-mono text-slate-500 uppercase w-[60px] text-right">
                          {activeMat.color}
                        </span>
                        <button
                          disabled={isLocked}
                          onClick={() =>
                            isImageFullColor
                              ? applyMatPatch({ color: defaultSwatchColor, tintEnabled: false })
                              : applyMatPatch({ color: defaults.color })
                          }
                          title={t.resetParam}
                          className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2.5 pt-1">
                  <SliderRow
                    label={t.glossiness}
                    tooltip={t.tipGlossiness}
                    value={activeMat.glossiness}
                    min={0}
                    max={1}
                    step={0.01}
                    display={`${Math.round(activeMat.glossiness * 100)}%`}
                    resetTitle={t.resetParam}
                    disabled={isLocked}
                    onReset={() => applyMatPatch({ glossiness: defaults.glossiness })}
                    onChange={(v) => applyMatPatch({ glossiness: v })}
                  />
                  <SliderRow
                    label={t.metallic}
                    tooltip={t.tipMetallic}
                    value={activeMat.metallic}
                    min={0}
                    max={1}
                    step={0.01}
                    display={`${Math.round(activeMat.metallic * 100)}%`}
                    resetTitle={t.resetParam}
                    disabled={isLocked}
                    onReset={() => applyMatPatch({ metallic: defaults.metallic })}
                    onChange={(v) => applyMatPatch({ metallic: v })}
                  />
                  <SliderRow
                    label={t.clearcoat}
                    tooltip={t.tipClearcoat}
                    value={activeMat.clearcoat}
                    min={0}
                    max={1}
                    step={0.01}
                    display={`${Math.round(activeMat.clearcoat * 100)}%`}
                    resetTitle={t.resetParam}
                    disabled={isLocked}
                    onReset={() => applyMatPatch({ clearcoat: defaults.clearcoat })}
                    onChange={(v) => applyMatPatch({ clearcoat: v })}
                  />
                  <SliderRow
                    label={t.smoothness}
                    tooltip={t.tipSmoothness}
                    value={activeMat.smoothness}
                    min={0}
                    max={1}
                    step={0.01}
                    display={`${Math.round(activeMat.smoothness * 100)}%`}
                    resetTitle={t.resetParam}
                    disabled={isLocked}
                    onReset={() => applyMatPatch({ smoothness: defaults.smoothness })}
                    onChange={(v) => applyMatPatch({ smoothness: v })}
                  />
                  {selectedLayer && (
                    <SliderRow
                      label={t.opacity}
                      tooltip={t.tipOpacity}
                      value={activeMat.opacity}
                      min={0.05}
                      max={1}
                      step={0.01}
                      display={`${Math.round(activeMat.opacity * 100)}%`}
                      resetTitle={t.resetParam}
                      disabled={isLocked}
                      onReset={() => applyMatPatch({ opacity: defaults.opacity })}
                      onChange={(v) => applyMatPatch({ opacity: v })}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

function IconBtn({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
    >
      {children}
    </button>
  );
}

function NumField({
  label,
  value,
  suffix,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (val: number) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 h-7">
      <span className="text-slate-400 font-medium w-3">{label}</span>
      <input
        type="number"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-transparent text-slate-800 font-mono outline-none text-right"
      />
      {suffix && <span className="text-slate-400">{suffix}</span>}
    </label>
  );
}

function SliderRow({
  label,
  tooltip,
  value,
  min,
  max,
  step,
  display,
  resetTitle,
  disabled,
  onReset,
  onChange,
}: {
  label: string;
  tooltip?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  resetTitle: string;
  disabled?: boolean;
  onReset: () => void;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <div className="flex items-center gap-1">
          <span className="text-slate-600 font-medium">{label}</span>
          {tooltip && <HelpTooltip text={tooltip} />}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-slate-500">{display}</span>
          <button
            onClick={onReset}
            disabled={disabled}
            title={resetTitle}
            className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
      <input
        type="range"
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}
