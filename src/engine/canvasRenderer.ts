/**
 * Renders the user's PS-style layer stack onto:
 *   1. Real-time 2D whiteboard & Three.js 3D PBR maps (albedo, metalness, roughness, clearcoat)
 *   2. Final export DecalSheet (2048/4096 RGBA) projected into the calibrated Route D safe zone
 *      with warm metallic RGB underneath Alpha=0 cutouts to prevent BC3/mipmap halos.
 */
import type { BaseLayer, CutoutShape, Layer, MaterialSettings } from '../types/editor';
import { hexToRgb01 } from '../types/editor';
import type { MaterialRowInput } from './lutBuilder';
import type { HemType } from '../data/capes';
import { getDecalById, decalToDataUrl } from '../data/decalPresets';
import { CAPE_EXPORT_UV_MAP } from '../data/capeSilhouette';
import { decodeUv0ToUv1WarpGrid, UV_WARP_GRID_SIZE } from '../data/uvWarpMap';
import { renderCutoutMaskCanvas } from '../data/cutoutPresets';

const imageCache = new Map<string, HTMLImageElement>();

export function loadCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function getCachedImageSync(src: string): HTMLImageElement | null {
  const img = imageCache.get(src);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Samples the dominant opaque color of an image or vanilla decal
 * on a tiny offscreen canvas, returning a lowercase `#rrggbb` hex string.
 */
export function sampleImageDominantHex(img: HTMLImageElement): string {
  try {
    const size = 48;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#f2c25c';
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    interface Bucket {
      sumR: number;
      sumG: number;
      sumB: number;
      count: number;
      chroma: number;
    }
    const buckets = new Map<number, Bucket>();
    let totalOpaque = 0;
    let totalChromatic = 0;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 100) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      totalOpaque++;
      if (chroma >= 24) totalChromatic++;

      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const existing = buckets.get(key);
      if (existing) {
        existing.sumR += r;
        existing.sumG += g;
        existing.sumB += b;
        existing.count++;
        if (chroma > existing.chroma) existing.chroma = chroma;
      } else {
        buckets.set(key, { sumR: r, sumG: g, sumB: b, count: 1, chroma });
      }
    }

    if (totalOpaque === 0 || buckets.size === 0) return '#f2c25c';

    const preferChromatic = totalChromatic / totalOpaque >= 0.15;
    let best: Bucket | null = null;
    for (const bucket of buckets.values()) {
      if (preferChromatic && bucket.chroma < 24) continue;
      if (!best || bucket.count > best.count) {
        best = bucket;
      }
    }
    if (!best) return '#f2c25c';

    const toHex = (n: number) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(best.sumR / best.count)}${toHex(best.sumG / best.count)}${toHex(best.sumB / best.count)}`;
  } catch {
    return '#f2c25c';
  }
}

export async function preloadLayerFonts(layers: Layer[]): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const tasks: Promise<unknown>[] = [];
  for (const l of layers) {
    if (l.type === 'text') {
      tasks.push(
        document.fonts.load(`${l.fontWeight} 64px ${l.fontFamily}`).catch(() => {})
      );
    }
  }
  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
  await document.fonts.ready.catch(() => {});
}

export function drawSingleLayerToCtx(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  canvasW: number,
  canvasH: number,
  overrideColor?: string
) {
  if (!layer.visible) return;
  const cx = layer.x * canvasW;
  const cy = layer.y * canvasH;
  const w = Math.max(1, layer.width * canvasW);
  const h = Math.max(1, layer.height * canvasH);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.material.opacity));

  if (layer.type === 'image') {
    const img = getCachedImageSync(layer.src);
    if (img) {
      if (overrideColor) {
        // Silhouette mask draw into offscreen canvas
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(w));
        off.height = Math.max(1, Math.round(h));
        const oc = off.getContext('2d')!;
        oc.drawImage(img, 0, 0, off.width, off.height);
        oc.globalCompositeOperation = 'source-in';
        oc.fillStyle = overrideColor;
        oc.fillRect(0, 0, off.width, off.height);
        ctx.drawImage(off, -w / 2, -h / 2, w, h);
      } else if (layer.material.mode === 'foil' || layer.material.tintEnabled) {
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(w));
        off.height = Math.max(1, Math.round(h));
        const oc = off.getContext('2d')!;
        oc.drawImage(img, 0, 0, off.width, off.height);
        oc.globalCompositeOperation = 'source-in';
        oc.fillStyle = layer.material.color;
        oc.fillRect(0, 0, off.width, off.height);
        ctx.drawImage(off, -w / 2, -h / 2, w, h);
      } else {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      }
    }
  } else if (layer.type === 'decal') {
    const preset = getDecalById(layer.decalId);
    if (preset) {
      const col = overrideColor ?? layer.material.color;
      const src = decalToDataUrl(preset, col);
      const img = getCachedImageSync(src);
      if (img) {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else if (overrideColor) {
        const baseImg = getCachedImageSync(decalToDataUrl(preset, layer.material.color));
        if (baseImg) {
          const off = document.createElement('canvas');
          off.width = Math.max(1, Math.round(w));
          off.height = Math.max(1, Math.round(h));
          const oc = off.getContext('2d')!;
          oc.drawImage(baseImg, 0, 0, off.width, off.height);
          oc.globalCompositeOperation = 'source-in';
          oc.fillStyle = overrideColor;
          oc.fillRect(0, 0, off.width, off.height);
          ctx.drawImage(off, -w / 2, -h / 2, w, h);
        }
        loadCachedImage(src).catch(() => {});
      } else {
        // Kick off preload so next frame draws crisply
        loadCachedImage(src).catch(() => {});
      }
    }
  } else if (layer.type === 'text') {
    const col = overrideColor ?? layer.material.color;
    const basePx = Math.max(12, Math.round(h * 0.78));
    ctx.font = `${layer.fontWeight} ${basePx}px ${layer.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Measure and stretch cleanly to fit layer width/height box
    const lines = layer.text.split('\n');
    const lineH = basePx * 1.15;
    const maxLineW = Math.max(
      1,
      ...lines.map((ln) => ctx.measureText(ln).width + Math.max(0, ln.length - 1) * layer.letterSpacing)
    );
    const totalH = lines.length * lineH;
    const sx = w / maxLineW;
    const sy = h / totalH;
    ctx.scale(sx, sy);

    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      const ly = (li - (lines.length - 1) / 2) * lineH;
      if (layer.strokeWidth > 0 && !overrideColor) {
        ctx.lineWidth = layer.strokeWidth * 2;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = layer.strokeColor;
        drawSpacedText(ctx, ln, 0, ly, layer.letterSpacing, true);
      }
      ctx.fillStyle = col;
      drawSpacedText(ctx, ln, 0, ly, layer.letterSpacing, false);
    }
  }

  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  spacing: number,
  stroke: boolean
) {
  if (!spacing || text.length <= 1) {
    if (stroke) ctx.strokeText(text, cx, cy);
    else ctx.fillText(text, cx, cy);
    return;
  }
  const widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let x = cx - totalW / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const cw = widths[i];
    if (stroke) ctx.strokeText(ch, x + cw / 2, cy);
    else ctx.fillText(ch, x + cw / 2, cy);
    x += cw + spacing;
  }
}

export async function preloadAllLayerAssets(layers: Layer[]): Promise<void> {
  const promises: Promise<unknown>[] = [preloadLayerFonts(layers)];
  for (const l of layers) {
    if (l.type === 'image') {
      promises.push(loadCachedImage(l.src).catch(() => {}));
    } else if (l.type === 'decal') {
      const preset = getDecalById(l.decalId);
      if (preset) {
        for (const c of [
          l.material.color,
          '#ffffff',
          '#000000',
          '#ff0000',
          '#00ff00',
          '#0000ff',
        ]) {
          promises.push(loadCachedImage(decalToDataUrl(preset, c)).catch(() => {}));
        }
      }
    }
  }
  await Promise.all(promises);
}

/**
 * Assigns up to 4 per-pixel addressable PBR material slots via IdMasksArray:
 *   Slot 0 (RGB = 0,0,0): ALWAYS base.material
 *   Slot 1 (R = 255):     1st distinct layer finish
 *   Slot 2 (G = 255):     2nd distinct layer finish
 *   Slot 3 (B = 255):     3rd distinct layer finish
 * Additional distinct finishes reuse the closest existing slot by L2 distance.
 */
export function collectPbrSlots(base: BaseLayer, layers: Layer[]): {
  rows: MaterialRowInput[];
  primaryFoilColor: string;
  layerSlotMap: Map<string, number>;
  slotIsFoil: boolean[];
} {
  interface SlotEntry {
    row: MaterialRowInput;
    isFoil: boolean;
    glossiness: number;
    metallic: number;
    clearcoat: number;
    smoothness: number;
  }

  const keyToSlot = new Map<string, number>();
  const slots: SlotEntry[] = [];
  const layerSlotMap = new Map<string, number>();
  let primaryFoilColor = '#f2c25c';
  let foundFoilLayer = false;

  const toEntry = (m: MaterialSettings, isFoil: boolean): SlotEntry => ({
    row: {
      colorRgb: hexToRgb01(m.color),
      glossiness: m.glossiness,
      metallic: isFoil ? Math.max(0.85, m.metallic) : m.metallic * 0.4,
      clearcoat: m.clearcoat,
      smoothness: m.smoothness,
    },
    isFoil,
    glossiness: m.glossiness,
    metallic: isFoil ? Math.max(0.85, m.metallic) : m.metallic * 0.4,
    clearcoat: m.clearcoat,
    smoothness: m.smoothness,
  });

  const makeKey = (m: MaterialSettings, isFoil: boolean) =>
    [
      m.mode,
      isFoil ? m.color : 'fc',
      Math.round(m.glossiness * 20),
      Math.round(m.metallic * 20),
      Math.round(m.clearcoat * 20),
      Math.round(m.smoothness * 20),
    ].join('|');

  const getOrAssignSlot = (m: MaterialSettings, isFoil: boolean): number => {
    const key = makeKey(m, isFoil);
    const existing = keyToSlot.get(key);
    if (existing !== undefined) return existing;

    const entry = toEntry(m, isFoil);
    if (slots.length < 4) {
      const idx = slots.length;
      slots.push(entry);
      keyToSlot.set(key, idx);
      return idx;
    }

    // Reuse closest existing slot by L2 distance on material parameters
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const df = (s.isFoil ? 1 : 0) - (entry.isFoil ? 1 : 0);
      const dg = s.glossiness - entry.glossiness;
      const dm = s.metallic - entry.metallic;
      const dc = s.clearcoat - entry.clearcoat;
      const ds = s.smoothness - entry.smoothness;
      const dist = df * df * 4 + dg * dg + dm * dm + dc * dc + ds * ds;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    keyToSlot.set(key, bestIdx);
    return bestIdx;
  };

  // Slot 0 (IdMasks RGB=0,0,0) is ALWAYS the base cloth material!
  getOrAssignSlot(base.material, base.material.mode === 'foil');

  for (const l of layers) {
    if (!l.visible) continue;
    const isFoil = l.material.mode === 'foil';
    if (isFoil && !foundFoilLayer) {
      foundFoilLayer = true;
      primaryFoilColor = l.material.color;
    }
    const slot = getOrAssignSlot(l.material, isFoil);
    layerSlotMap.set(l.id, slot);
  }
  if (!foundFoilLayer && base.material.mode === 'foil') {
    primaryFoilColor = base.color;
  }

  return {
    rows: slots.map((s) => s.row),
    primaryFoilColor,
    layerSlotMap,
    slotIsFoil: slots.map((s) => s.isFoil),
  };
}

/**
 * Generates synchronized albedo + metalness + roughness + clearcoat canvases
 * for real-time Three.js 3D live cape preview.
 */
export function renderPreviewPbrCanvases(
  base: BaseLayer,
  layers: Layer[],
  size: number,
  targets: {
    albedo: HTMLCanvasElement;
    metalness: HTMLCanvasElement;
    roughness: HTMLCanvasElement;
    clearcoat: HTMLCanvasElement;
  }
) {
  const { albedo, metalness, roughness, clearcoat } = targets;
  for (const c of [albedo, metalness, roughness, clearcoat]) {
    if (c.width !== size || c.height !== size) {
      c.width = size;
      c.height = size;
    }
  }

  const ac = albedo.getContext('2d')!;
  const mc = metalness.getContext('2d')!;
  const rc = roughness.getContext('2d')!;
  const cc = clearcoat.getContext('2d')!;

  // Base cloth fills
  ac.globalAlpha = 1;
  ac.fillStyle = base.color;
  ac.fillRect(0, 0, size, size);

  const grayByte = (v: number) => {
    const n = Math.max(0, Math.min(255, Math.round(v * 255)));
    return `rgb(${n},${n},${n})`;
  };

  mc.fillStyle = grayByte(base.material.mode === 'foil' ? Math.max(0.85, base.material.metallic) : base.material.metallic);
  mc.fillRect(0, 0, size, size);

  rc.fillStyle = grayByte(0.94 - base.material.glossiness * 0.80);
  rc.fillRect(0, 0, size, size);

  cc.fillStyle = grayByte(base.material.clearcoat);
  cc.fillRect(0, 0, size, size);

  // Subtle woven fabric micro-texture on base cloth (attenuated by smoothness)
  const weaveStrength = (1 - base.material.smoothness) * 0.045;
  if (weaveStrength > 0.004) {
    ac.save();
    ac.strokeStyle = `rgba(255,255,255,${weaveStrength.toFixed(3)})`;
    ac.lineWidth = 1;
    const step = Math.max(4, Math.round(size / 128));
    for (let i = 0; i < size; i += step) {
      ac.beginPath();
      ac.moveTo(i, 0);
      ac.lineTo(i, size);
      ac.stroke();
    }
    ac.restore();
  }

  // Draw ordered layers onto all 4 PBR maps
  for (const layer of layers) {
    if (!layer.visible) continue;
    drawSingleLayerToCtx(ac, layer, size, size);

    const mVal = layer.material.mode === 'foil' ? Math.max(0.92, layer.material.metallic) : layer.material.metallic;
    const rVal = 0.94 - layer.material.glossiness * 0.80;
    const cVal = layer.material.clearcoat;

    drawSingleLayerToCtx(mc, layer, size, size, grayByte(mVal));
    drawSingleLayerToCtx(rc, layer, size, size, grayByte(rVal));
    drawSingleLayerToCtx(cc, layer, size, size, grayByte(cVal));
  }
}

/**
 * Renders the final Helldivers 2 DecalSheet RGBA pixel buffer (2048x2048 or 4096x4096)
 * mapped 1:1 from whiteboard [wbMin..wbMin+wbSpan] into native cape mesh UV
 * [gameX0..gameX0+gameW] x [gameY0..gameY0+gameH] (matching CapeLut c4=1,1).
 *
 * When `transparentBase` is true (default for capes with IdMasksArray):
 *   - Empty base cloth & metallic foil areas stay Alpha=0 (transparent), so MaterialLut[r0]
 *     renders pure base cloth and IdMasksArray + MaterialLut[r1..r3] render metallic foil
 *     100% natively with ZERO opaque DecalSheet covering or graying out thin strokes!
 *   - Only `fullcolor` (non-foil) layers write Alpha > 0 on the front face.
 */
export async function renderExportDecalSheet(
  base: BaseLayer,
  layers: Layer[],
  atlasSize: 2048 | 4096,
  transparentBase = true
): Promise<{ rgba: Uint8Array; primaryFoilColor: string; pbrRows: MaterialRowInput[]; foilCoveragePct: number }> {
  await preloadAllLayerAssets(layers);

  const { wbMin, wbSpan, gameX0, gameY0, gameW, gameH } = CAPE_EXPORT_UV_MAP;
  const scaleX = gameW / wbSpan;
  const scaleY = gameH / wbSpan;
  const tx = (gameX0 - wbMin * scaleX) * atlasSize;
  const ty = (gameY0 - wbMin * scaleY) * atlasSize;

  // Color canvas (full atlas padded with base cloth color so zero dark BC3 edge bleeding occurs)
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = atlasSize;
  colorCanvas.height = atlasSize;
  const cCtx = colorCanvas.getContext('2d')!;
  cCtx.fillStyle = base.color;
  cCtx.fillRect(0, 0, atlasSize, atlasSize);

  // Alpha mask canvas: white = opaque DecalSheet pixel (Alpha > 0)
  const decalAlphaCanvas = document.createElement('canvas');
  decalAlphaCanvas.width = atlasSize;
  decalAlphaCanvas.height = atlasSize;
  const aCtx = decalAlphaCanvas.getContext('2d')!;
  aCtx.clearRect(0, 0, atlasSize, atlasSize);
  if (!transparentBase && base.material.mode !== 'foil') {
    aCtx.fillStyle = '#ffffff';
    aCtx.fillRect(0, 0, atlasSize, atlasSize);
  }

  // Render layers in exact native game mesh UV coordinates
  cCtx.save();
  cCtx.translate(tx, ty);
  cCtx.scale(scaleX, scaleY);
  aCtx.save();
  aCtx.translate(tx, ty);
  aCtx.scale(scaleX, scaleY);

  for (const layer of layers) {
    if (!layer.visible) continue;
    drawSingleLayerToCtx(cCtx, layer, atlasSize, atlasSize);
    if (transparentBase) {
      if (layer.material.mode === 'foil') {
        // Metallic layer stacked above full-color artwork clears alpha back to 0
        aCtx.globalCompositeOperation = 'destination-out';
        drawSingleLayerToCtx(aCtx, layer, atlasSize, atlasSize, '#ffffff');
      } else {
        // Only full-color artwork writes opaque DecalSheet alpha
        aCtx.globalCompositeOperation = 'source-over';
        drawSingleLayerToCtx(aCtx, layer, atlasSize, atlasSize, '#ffffff');
      }
    } else if (layer.material.mode === 'foil') {
      aCtx.globalCompositeOperation = 'destination-out';
      drawSingleLayerToCtx(aCtx, layer, atlasSize, atlasSize, '#ffffff');
    } else if (base.material.mode === 'foil') {
      aCtx.globalCompositeOperation = 'source-over';
      drawSingleLayerToCtx(aCtx, layer, atlasSize, atlasSize, '#ffffff');
    }
  }

  aCtx.globalCompositeOperation = 'source-over';
  cCtx.restore();
  aCtx.restore();

  const colorData = cCtx.getImageData(0, 0, atlasSize, atlasSize).data;
  const alphaMaskData = aCtx.getImageData(0, 0, atlasSize, atlasSize).data;
  const rgba = new Uint8Array(atlasSize * atlasSize * 4);

  let opaquePx = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const outA = alphaMaskData[i + 3];
    rgba[i] = colorData[i];
    rgba[i + 1] = colorData[i + 1];
    rgba[i + 2] = colorData[i + 2];
    rgba[i + 3] = outA;
    if (outA > 127) opaquePx++;
  }

  const { rows: pbrRows, primaryFoilColor } = collectPbrSlots(base, layers);
  const safeAreaPx = gameW * atlasSize * (gameH * atlasSize);
  const foilCoveragePct = transparentBase
    ? ((safeAreaPx - Math.min(safeAreaPx, opaquePx)) / safeAreaPx) * 100
    : ((safeAreaPx - opaquePx) / safeAreaPx) * 100;
  return { rgba, primaryFoilColor, pbrRows, foilCoveragePct };
}

/**
 * Renders the Helldivers 2 IdMasksArray RGBA8 texture:
 *   - A: Cutout silhouette with ~2px soft SDF anti-aliased ramp
 *   - R/G/B: Per-pixel material slot masks mapped 1:1 with the DecalSheet:
 *       RGB=(0,0,0) -> MaterialLut row 0 (base cloth)
 *       R=255       -> MaterialLut row 1
 *       G=255       -> MaterialLut row 2
 *       B=255       -> MaterialLut row 3
 */
export async function renderExportIdMasksRgba(
  cutout: CutoutShape,
  hemType: HemType,
  size: number,
  vanillaMaskSrc?: string | null,
  base?: BaseLayer,
  layers?: Layer[]
): Promise<Uint8Array> {
  if (cutout.customMaskSrc) {
    await loadCachedImage(cutout.customMaskSrc).catch(() => {});
  } else if (cutout.preset === 'vanilla' && vanillaMaskSrc) {
    await loadCachedImage(vanillaMaskSrc).catch(() => {});
  }
  if (layers && layers.length > 0) {
    await preloadAllLayerAssets(layers);
  }

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = size;
  rawCanvas.height = size;
  renderCutoutMaskCanvas(rawCanvas, cutout, hemType, size, false, vanillaMaskSrc);

  const { wbMin, wbSpan, gameX0, gameY0, gameW, gameH } = CAPE_EXPORT_UV_MAP;
  const wb0 = wbMin * size;
  const wbLen = wbSpan * size;
  const gX0 = gameX0 * size;
  const gY0 = gameY0 * size;
  const gW = gameW * size;
  const gH = gameH * size;

  const softCanvas = document.createElement('canvas');
  softCanvas.width = size;
  softCanvas.height = size;
  const sctx = softCanvas.getContext('2d')!;
  sctx.clearRect(0, 0, size, size);
  sctx.filter = `blur(${(2.0 * (size / 512)).toFixed(2)}px)`;
  sctx.drawImage(rawCanvas, wb0, wb0, wbLen, wbLen, gX0, gY0, gW, gH);
  sctx.filter = 'none';

  const alphaData = sctx.getImageData(0, 0, size, size).data;
  const out = new Uint8Array(size * size * 4);

  if (base && layers && layers.length > 0) {
    const { layerSlotMap } = collectPbrSlots(base, layers);
    const slotColors = ['#000000', '#ff0000', '#00ff00', '#0000ff'];

    // Render material slots at 2x resolution in exact DecalSheet UV1 space
    const hiSize = size * 2;
    const scaleX = gameW / wbSpan;
    const scaleY = gameH / wbSpan;
    const tx = (gameX0 - wbMin * scaleX) * hiSize;
    const ty = (gameY0 - wbMin * scaleY) * hiSize;

    const matCanvas = document.createElement('canvas');
    matCanvas.width = hiSize;
    matCanvas.height = hiSize;
    const mCtx = matCanvas.getContext('2d')!;
    mCtx.fillStyle = '#000000';
    mCtx.fillRect(0, 0, hiSize, hiSize);
    mCtx.save();
    mCtx.translate(tx, ty);
    mCtx.scale(scaleX, scaleY);

    for (const layer of layers) {
      if (!layer.visible) continue;
      const slot = layerSlotMap.get(layer.id) ?? 0;
      const col = slotColors[slot] ?? '#000000';
      drawSingleLayerToCtx(mCtx, layer, hiSize, hiSize, col);
    }
    mCtx.restore();

    const mData = mCtx.getImageData(0, 0, hiSize, hiSize).data;
    const warpGrid = decodeUv0ToUv1WarpGrid();
    const G = UV_WARP_GRID_SIZE;
    const maxG = G - 1.0001;
    const maxHi = hiSize - 1;
    const invSize = 1 / size;

    // Resample matCanvas (UV1) -> IdMasksArray (UV0) using exact MESH 4088 UV0->UV1 warp table
    for (let y = 0; y < size; y++) {
      const v0 = (y + 0.5) * invSize;
      const fy = v0 * G - 0.5;
      const cfy = fy < 0 ? 0 : fy > maxG ? maxG : fy;
      const gy0 = cfy | 0;
      const gy1 = gy0 + 1 < G ? gy0 + 1 : G - 1;
      const wy = cfy - gy0;
      const wy0 = 1 - wy;
      const rowG0 = gy0 * G;
      const rowG1 = gy1 * G;
      const rowOut = y * size;

      for (let x = 0; x < size; x++) {
        const u0 = (x + 0.5) * invSize;
        const fx = u0 * G - 0.5;
        const cfx = fx < 0 ? 0 : fx > maxG ? maxG : fx;
        const gx0 = cfx | 0;
        const gx1 = gx0 + 1 < G ? gx0 + 1 : G - 1;
        const wx = cfx - gx0;
        const wx0 = 1 - wx;

        const w00 = wx0 * wy0;
        const w10 = wx * wy0;
        const w01 = wx0 * wy;
        const w11 = wx * wy;
        const i00 = (rowG0 + gx0) * 2;
        const i10 = (rowG0 + gx1) * 2;
        const i01 = (rowG1 + gx0) * 2;
        const i11 = (rowG1 + gx1) * 2;

        const du = warpGrid[i00] * w00 + warpGrid[i10] * w10 + warpGrid[i01] * w01 + warpGrid[i11] * w11;
        const dv = warpGrid[i00 + 1] * w00 + warpGrid[i10 + 1] * w10 + warpGrid[i01 + 1] * w01 + warpGrid[i11 + 1] * w11;

        const sxRaw = (u0 + du) * hiSize - 0.5;
        const syRaw = (v0 + dv) * hiSize - 0.5;
        const sx = sxRaw < 0 ? 0 : sxRaw > maxHi ? maxHi : sxRaw;
        const sy = syRaw < 0 ? 0 : syRaw > maxHi ? maxHi : syRaw;
        const sx0 = sx | 0;
        const sy0 = sy | 0;
        const sx1 = sx0 < maxHi ? sx0 + 1 : maxHi;
        const sy1 = sy0 < maxHi ? sy0 + 1 : maxHi;
        const sfx = sx - sx0;
        const sfy = sy - sy0;
        const sw00 = (1 - sfx) * (1 - sfy);
        const sw10 = sfx * (1 - sfy);
        const sw01 = (1 - sfx) * sfy;
        const sw11 = sfx * sfy;

        const p00 = (sy0 * hiSize + sx0) * 4;
        const p10 = (sy0 * hiSize + sx1) * 4;
        const p01 = (sy1 * hiSize + sx0) * 4;
        const p11 = (sy1 * hiSize + sx1) * 4;

        const mr = mData[p00] * sw00 + mData[p10] * sw10 + mData[p01] * sw01 + mData[p11] * sw11;
        const mg = mData[p00 + 1] * sw00 + mData[p10 + 1] * sw10 + mData[p01 + 1] * sw01 + mData[p11 + 1] * sw11;
        const mb = mData[p00 + 2] * sw00 + mData[p10 + 2] * sw10 + mData[p01 + 2] * sw01 + mData[p11 + 2] * sw11;

        const oi = (rowOut + x) * 4;
        const maxVal = mr >= mg ? (mr >= mb ? mr : mb) : mg >= mb ? mg : mb;
        if (maxVal >= 128) {
          if (mr >= mg && mr >= mb) {
            out[oi] = 255;
            out[oi + 1] = 0;
            out[oi + 2] = 0;
          } else if (mg >= mr && mg >= mb) {
            out[oi] = 0;
            out[oi + 1] = 255;
            out[oi + 2] = 0;
          } else {
            out[oi] = 0;
            out[oi + 1] = 0;
            out[oi + 2] = 255;
          }
        } else {
          out[oi] = 0;
          out[oi + 1] = 0;
          out[oi + 2] = 0;
        }
        out[oi + 3] = alphaData[oi + 3];
      }
    }
  } else {
    for (let i = 0; i < out.length; i += 4) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = alphaData[i + 3];
    }
  }
  return out;
}
