import type { HemType } from './capes';
import { CAPE_BELL_POLYGON, getHemClipPolygon } from './capeSilhouette';
import type { CutoutPresetId, CutoutShape, CutoutStroke } from '../types/editor';
import { getCachedImageSync, loadCachedImage } from '../engine/canvasRenderer';

export interface CutoutPreset {
  id: CutoutPresetId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  /** SVG polygon(s) in 0..100 viewBox for crisp silhouette icon preview. */
  getPreviewPolygons: (hemType: HemType) => Array<Array<[number, number]>>;
}

function toSvgPts(poly: Array<[number, number]>): Array<[number, number]> {
  return poly.map(([u, v]) => [u * 100, v * 100]);
}

export function polygonToSvgPointsAttr(poly: Array<[number, number]>): string {
  return poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

const SINGLE_RIBBON_POLY: Array<[number, number]> = [
  [0.365, 0.024], [0.398, 0.008], [0.432, 0.032], [0.467, 0.062], [0.5, 0.075],
  [0.533, 0.062], [0.568, 0.032], [0.602, 0.008], [0.635, 0.024],
  [0.632, 0.095], [0.596, 0.145], [0.572, 0.185], [0.565, 0.25],
  [0.57, 0.45], [0.578, 0.72], [0.585, 0.90], [0.50, 0.985],
  [0.415, 0.90], [0.422, 0.72], [0.43, 0.45], [0.435, 0.25],
  [0.428, 0.185], [0.404, 0.145], [0.368, 0.095],
];

const TWIN_RIBBONS_POLY: Array<[number, number]> = [
  // Continuous shoulder collar arching cleanly into two symmetrical ribbons
  [0.365, 0.024], [0.398, 0.008], [0.432, 0.032], [0.467, 0.062], [0.5, 0.075],
  [0.533, 0.062], [0.568, 0.032], [0.602, 0.008], [0.635, 0.024],
  [0.642, 0.105], [0.668, 0.19], [0.70, 0.34], [0.742, 0.56], [0.79, 0.80],
  [0.805, 0.91], [0.71, 0.97], [0.625, 0.88], [0.60, 0.68], [0.572, 0.42],
  [0.548, 0.23], [0.525, 0.16], [0.50, 0.148], [0.475, 0.16], [0.452, 0.23],
  [0.428, 0.42], [0.40, 0.68], [0.375, 0.88], [0.29, 0.97], [0.195, 0.91],
  [0.21, 0.80], [0.258, 0.56], [0.30, 0.34], [0.332, 0.19], [0.358, 0.105],
];

const TRIPLE_RIBBONS_POLY: Array<[number, number]> = [
  // Shoulder yoke splitting into 3 distinct vertical streamers
  [0.365, 0.024], [0.398, 0.008], [0.432, 0.032], [0.467, 0.062], [0.5, 0.075],
  [0.533, 0.062], [0.568, 0.032], [0.602, 0.008], [0.635, 0.024],
  [0.645, 0.12], [0.685, 0.22], [0.76, 0.48], [0.85, 0.78], [0.87, 0.89],
  [0.785, 0.935], [0.72, 0.84], [0.665, 0.55], [0.618, 0.28], [0.585, 0.185],
  [0.56, 0.28], [0.565, 0.56], [0.568, 0.86], [0.50, 0.975], [0.432, 0.86],
  [0.435, 0.56], [0.44, 0.28], [0.415, 0.185], [0.382, 0.28], [0.335, 0.55],
  [0.28, 0.84], [0.215, 0.935], [0.13, 0.89], [0.15, 0.78], [0.24, 0.48],
  [0.315, 0.22], [0.355, 0.12],
];

const SLIM_SCARF_POLY: Array<[number, number]> = [
  [0.365, 0.024], [0.398, 0.008], [0.432, 0.032], [0.467, 0.062], [0.5, 0.075],
  [0.533, 0.062], [0.568, 0.032], [0.602, 0.008], [0.635, 0.024],
  [0.646, 0.115], [0.675, 0.23], [0.708, 0.44], [0.73, 0.68], [0.735, 0.88],
  [0.655, 0.972], [0.58, 0.88], [0.57, 0.66], [0.558, 0.42], [0.54, 0.23],
  [0.50, 0.155], [0.42, 0.13], [0.368, 0.095],
];

const SWALLOWTAIL_POLY: Array<[number, number]> = [
  ...CAPE_BELL_POLYGON.filter(([, v]) => v < 0.85),
  [0.985, 0.865],
  [0.86, 0.95],
  [0.72, 0.97],
  [0.63, 0.85],
  [0.50, 0.56],
  [0.37, 0.85],
  [0.28, 0.97],
  [0.14, 0.95],
  [0.015, 0.865],
];

const DIAGONAL_POLY: Array<[number, number]> = CAPE_BELL_POLYGON.map(([u, v]) => {
  if (v < 0.46) return [u, v];
  const slope = 0.50 + 0.47 * u;
  return [u, Math.min(v, slope)];
});

const BATTLE_TORN_POLY: Array<[number, number]> = [
  ...CAPE_BELL_POLYGON.filter(([, v]) => v < 0.72),
  [0.97, 0.79], [0.90, 0.88], [0.85, 0.77], [0.79, 0.93], [0.71, 0.82],
  [0.66, 0.95], [0.59, 0.74], [0.53, 0.96], [0.47, 0.80], [0.41, 0.94],
  [0.34, 0.73], [0.27, 0.92], [0.20, 0.79], [0.13, 0.89], [0.07, 0.77],
  [0.03, 0.81],
];

export function getPresetPolygons(
  presetId: CutoutPresetId,
  hemType: HemType
): Array<Array<[number, number]>> {
  switch (presetId) {
    case 'full':
      return [CAPE_BELL_POLYGON];
    case 'single-ribbon':
      return [SINGLE_RIBBON_POLY];
    case 'twin-ribbons':
      return [TWIN_RIBBONS_POLY];
    case 'triple-ribbons':
      return [TRIPLE_RIBBONS_POLY];
    case 'slim-scarf':
      return [SLIM_SCARF_POLY];
    case 'short':
      return [getHemClipPolygon('short')];
    case 'swallowtail':
      return [SWALLOWTAIL_POLY];
    case 'diagonal':
      return [DIAGONAL_POLY];
    case 'battle-torn':
      return [BATTLE_TORN_POLY];
    case 'vanilla':
    default:
      return [getHemClipPolygon(hemType)];
  }
}

export const CUTOUT_PRESETS: CutoutPreset[] = [
  {
    id: 'full',
    nameZh: '完整长摆',
    nameEn: 'Full Long',
    descZh: '完整铺满标准长披风区域（默认）',
    descEn: 'Full standard long bell (default)',
    getPreviewPolygons: (hemType) => getPresetPolygons('full', hemType).map(toSvgPts),
  },
  {
    id: 'vanilla',
    nameZh: '本披风原版轮廓',
    nameEn: 'Original Shape',
    descZh: '使用当前披风的游戏原版轮廓',
    descEn: 'Use this cape’s original in-game silhouette',
    getPreviewPolygons: (hemType) => getPresetPolygons('vanilla', hemType).map(toSvgPts),
  },
  {
    id: 'single-ribbon',
    nameZh: '单条飘带',
    nameEn: 'Single Ribbon',
    descZh: '修长居中的单股长飘带',
    descEn: 'Sleek centered streamer',
    getPreviewPolygons: (hemType) => getPresetPolygons('single-ribbon', hemType).map(toSvgPts),
  },
  {
    id: 'twin-ribbons',
    nameZh: '双条飘带',
    nameEn: 'Twin Ribbons',
    descZh: '对称分叉的双股灵动飘带',
    descEn: 'Symmetrical split streamers',
    getPreviewPolygons: (hemType) => getPresetPolygons('twin-ribbons', hemType).map(toSvgPts),
  },
  {
    id: 'triple-ribbons',
    nameZh: '三股流苏',
    nameEn: 'Triple Streamers',
    descZh: '三股垂直垂坠流苏造型',
    descEn: 'Three parallel streamers',
    getPreviewPolygons: (hemType) => getPresetPolygons('triple-ribbons', hemType).map(toSvgPts),
  },
  {
    id: 'slim-scarf',
    nameZh: '单肩窄丝带',
    nameEn: 'Slim Scarf',
    descZh: '斜向垂落的不对称窄围巾',
    descEn: 'Asymmetric shoulder scarf',
    getPreviewPolygons: (hemType) => getPresetPolygons('slim-scarf', hemType).map(toSvgPts),
  },
  {
    id: 'short',
    nameZh: '短款剪裁',
    nameEn: 'Cropped Short',
    descZh: '利落干练的短披风下摆',
    descEn: 'Short crisp cropped hem',
    getPreviewPolygons: (hemType) => getPresetPolygons('short', hemType).map(toSvgPts),
  },
  {
    id: 'swallowtail',
    nameZh: '燕尾双尖',
    nameEn: 'Swallowtail',
    descZh: '大幅深 V 开叉双燕尾',
    descEn: 'Deep central V-cut tail',
    getPreviewPolygons: (hemType) => getPresetPolygons('swallowtail', hemType).map(toSvgPts),
  },
  {
    id: 'diagonal',
    nameZh: '斜裁下摆',
    nameEn: 'Diagonal Cut',
    descZh: '左短右长的动感斜裁边',
    descEn: 'Steep angled hem cut',
    getPreviewPolygons: (hemType) => getPresetPolygons('diagonal', hemType).map(toSvgPts),
  },
  {
    id: 'battle-torn',
    nameZh: '战损锯齿',
    nameEn: 'Battle Torn',
    descZh: '不规则撕裂的战损下摆',
    descEn: 'Jagged battle-worn hem',
    getPreviewPolygons: (hemType) => getPresetPolygons('battle-torn', hemType).map(toSvgPts),
  },
];

function tracePoly(ctx: CanvasRenderingContext2D, poly: Array<[number, number]>, size: number) {
  if (poly.length === 0) return;
  ctx.beginPath();
  poly.forEach(([u, v], i) => {
    const px = u * size;
    const py = v * size;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawStrokePath(
  ctx: CanvasRenderingContext2D,
  stroke: CutoutStroke,
  size: number,
  mirrorX: boolean
) {
  const pts = stroke.points;
  if (pts.length === 0) return;
  const px = (u: number) => (mirrorX ? 1 - u : u) * size;
  const py = (v: number) => v * size;
  const r = Math.max(1, (stroke.size * size) / 2);

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(px(pts[0][0]), py(pts[0][1]), r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.lineWidth = Math.max(2, stroke.size * size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px(pts[0][0]), py(pts[0][1]));
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(px(pts[i][0]), py(pts[i][1]));
  }
  ctx.stroke();
}

const luminanceMaskCache = new Map<string, HTMLCanvasElement>();

function getNormalizedCustomMaskCanvas(src: string, img: HTMLImageElement): HTMLCanvasElement {
  const existing = luminanceMaskCache.get(src);
  if (existing) return existing;

  const w = Math.min(512, Math.max(64, img.naturalWidth));
  const h = Math.min(512, Math.max(64, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  let transparentCount = 0;
  for (let i = 3; i < d.length; i += 16) {
    if (d[i] < 220) transparentCount++;
  }
  const hasRealAlpha = transparentCount > d.length / (16 * 50); // >2% transparent pixels

  for (let i = 0; i < d.length; i += 4) {
    const a = hasRealAlpha
      ? d[i + 3]
      : Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = 255;
    d[i + 1] = 255;
    d[i + 2] = 255;
    d[i + 3] = a;
  }
  ctx.putImageData(imgData, 0, 0);
  luminanceMaskCache.set(src, c);
  return c;
}

/** Returns true when the cape's IdMasksArray must be exported to match the current cutout state. */
export function shouldExportIdMasks(
  cutout: CutoutShape,
  isVanillaFullBell: boolean
): boolean {
  if (cutout.strokes.length > 0 || Boolean(cutout.customMaskSrc)) return true;
  if (cutout.preset === 'vanilla') return false;
  if (cutout.preset === 'full') return !isVanillaFullBell;
  return true;
}

/**
 * Renders the cape's visible-region cutout mask into `targetCanvas`.
 * - bgOpaqueBlack = false: transparent background + white opaque cloth (for 2D destination-in & export alpha)
 * - bgOpaqueBlack = true:  opaque #000000 background + white opaque cloth (for Three.js alphaMap)
 * Always clips strictly inside CAPE_BELL_POLYGON.
 */
export function renderCutoutMaskCanvas(
  targetCanvas: HTMLCanvasElement,
  cutout: CutoutShape,
  hemType: HemType,
  size: number,
  bgOpaqueBlack: boolean,
  vanillaMaskSrc?: string | null
) {
  if (targetCanvas.width !== size || targetCanvas.height !== size) {
    targetCanvas.width = size;
    targetCanvas.height = size;
  }
  const work = bgOpaqueBlack ? document.createElement('canvas') : targetCanvas;
  if (bgOpaqueBlack) {
    work.width = size;
    work.height = size;
  }

  const ctx = work.getContext('2d')!;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, size, size);

  // 1. Draw base silhouette: uploaded custom mask > authentic extracted vanilla mask > preset polygon
  let drewBaseImage = false;
  if (cutout.customMaskSrc) {
    const img = getCachedImageSync(cutout.customMaskSrc);
    if (img) {
      const normalized = getNormalizedCustomMaskCanvas(cutout.customMaskSrc, img);
      ctx.drawImage(normalized, 0, 0, size, size);
      drewBaseImage = true;
    } else {
      loadCachedImage(cutout.customMaskSrc).catch(() => {});
    }
  } else if (cutout.preset === 'vanilla' && vanillaMaskSrc) {
    const img = getCachedImageSync(vanillaMaskSrc);
    if (img) {
      const normalized = getNormalizedCustomMaskCanvas(vanillaMaskSrc, img);
      ctx.drawImage(normalized, 0, 0, size, size);
      drewBaseImage = true;
    } else {
      loadCachedImage(vanillaMaskSrc).catch(() => {});
    }
  }
  if (!drewBaseImage) {
    ctx.fillStyle = '#ffffff';
    const polys = getPresetPolygons(cutout.preset, hemType);
    for (const poly of polys) {
      tracePoly(ctx, poly, size);
      ctx.fill();
    }
  }

  // 2. Replay brush strokes in order
  for (const stroke of cutout.strokes) {
    if (stroke.mode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#000000';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
    }
    drawStrokePath(ctx, stroke, size, false);
    if (stroke.symmetryX) {
      drawStrokePath(ctx, stroke, size, true);
    }
  }

  // 3. Always clamp to outer bell UV silhouette so invisible padding stays transparent
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = '#ffffff';
  tracePoly(ctx, CAPE_BELL_POLYGON, size);
  ctx.fill();
  ctx.restore();

  if (bgOpaqueBlack) {
    const tctx = targetCanvas.getContext('2d')!;
    tctx.save();
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.globalCompositeOperation = 'source-over';
    tctx.fillStyle = '#000000';
    tctx.fillRect(0, 0, size, size);
    tctx.drawImage(work, 0, 0);
    tctx.restore();
  }
}
