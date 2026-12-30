export type Locale = 'zh' | 'en';

export type MaterialMode = 'fullcolor' | 'foil';

export interface MaterialSettings {
  mode: MaterialMode;
  color: string;       // hex color used for foil mode / decal / text / base / tinted image
  tintEnabled?: boolean; // when true in fullcolor mode on an image layer, tints opaque pixels to `color`
  glossiness: number;  // 0..1
  metallic: number;    // 0..1
  clearcoat: number;   // 0..1
  smoothness: number;  // 0..1
  opacity: number;     // 0..1
}

export interface BaseLayer {
  color: string;
  locked: boolean;
  material: MaterialSettings;
}

interface LayerBase {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  /** Normalized center position in [0..1] x [0..1] on the bell UV whiteboard */
  x: number;
  y: number;
  /** Normalized width & height relative to whiteboard dimensions */
  width: number;
  height: number;
  /** Rotation in degrees */
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  material: MaterialSettings;
}

export interface ImageLayer extends LayerBase {
  type: 'image';
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  defaultColor?: string;
}

export interface TextLayer extends LayerBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontWeight: number;
  strokeColor: string;
  strokeWidth: number;
  letterSpacing: number;
}

export interface DecalLayer extends LayerBase {
  type: 'decal';
  decalId: string;
}

export type Layer = ImageLayer | TextLayer | DecalLayer;

export type ExportResolution = 2048 | 4096;

export type EditorMode = 'design' | 'cutout';

export type CutoutPresetId =
  | 'vanilla'
  | 'full'
  | 'single-ribbon'
  | 'twin-ribbons'
  | 'triple-ribbons'
  | 'slim-scarf'
  | 'short'
  | 'swallowtail'
  | 'diagonal'
  | 'battle-torn';

export interface CutoutStroke {
  mode: 'erase' | 'restore';
  size: number; // normalized brush diameter in [0.015..0.18]
  symmetryX: boolean;
  points: Array<[number, number]>; // normalized [u, v] in [0..1]
}

export interface CutoutBrushSettings {
  tool: 'erase' | 'restore';
  size: number; // normalized diameter, default 0.06
  symmetryX: boolean; // default true
}

export interface CutoutState {
  preset: CutoutPresetId;
  customMaskSrc: string | null;
  strokes: CutoutStroke[];
  modified: boolean;
}

export type CutoutShape = Pick<CutoutState, 'preset' | 'customMaskSrc' | 'strokes'>;

export const DEFAULT_CUTOUT_STATE: CutoutState = {
  preset: 'full',
  customMaskSrc: null,
  strokes: [],
  modified: false,
};

export interface ExportOptions {
  resolution: ExportResolution;
  includeIdMasks: boolean;
  includeSharedLutNote: boolean;
}

export interface EditorState {
  base: BaseLayer;
  layers: Layer[]; // index 0 = bottom, last index = top
  cutout: CutoutState;
}

export interface MaterialPreset {
  id: string;
  group: 'surface' | 'metal';
  labelZh: string;
  labelEn: string;
  swatch: string;
  settings: Partial<MaterialSettings>;
}

export const DEFAULT_BASE_COLOR = '#e4dccb';

export const DEFAULT_CLOTH_MATERIAL: MaterialSettings = {
  mode: 'fullcolor',
  color: DEFAULT_BASE_COLOR,
  glossiness: 0.14,
  metallic: 0.0,
  clearcoat: 0.0,
  smoothness: 0.25,
  opacity: 1.0,
};

export const MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'matte',
    group: 'surface',
    labelZh: '哑光布',
    labelEn: 'Matte Cloth',
    swatch: 'linear-gradient(135deg, #475569, #334155)',
    settings: { mode: 'fullcolor', glossiness: 0.12, metallic: 0.0, clearcoat: 0.0, smoothness: 0.2 },
  },
  {
    id: 'silk',
    group: 'surface',
    labelZh: '柔光丝绸',
    labelEn: 'Soft Silk',
    swatch: 'linear-gradient(135deg, #cbd5e1, #64748b 55%, #e2e8f0)',
    settings: { mode: 'fullcolor', glossiness: 0.56, metallic: 0.0, clearcoat: 0.35, smoothness: 0.85 },
  },
  {
    id: 'vinyl',
    group: 'surface',
    labelZh: '高光漆皮',
    labelEn: 'Glossy Vinyl',
    swatch: 'linear-gradient(135deg, #0f172a, #64748b 45%, #0f172a)',
    settings: { mode: 'fullcolor', glossiness: 0.86, metallic: 0.0, clearcoat: 0.9, smoothness: 1.0 },
  },
  {
    id: 'gold24k',
    group: 'metal',
    labelZh: '24K 金箔',
    labelEn: '24K Gold Foil',
    swatch: 'linear-gradient(135deg, #b8860b, #fde047 50%, #a16207)',
    settings: { mode: 'foil', color: '#f2c25c', glossiness: 0.9, metallic: 1.0, clearcoat: 1.0, smoothness: 1.0 },
  },
  {
    id: 'silver',
    group: 'metal',
    labelZh: '拉丝秘银',
    labelEn: 'Brushed Silver',
    swatch: 'linear-gradient(135deg, #64748b, #f8fafc 50%, #94a3b8)',
    settings: { mode: 'foil', color: '#d8dee9', glossiness: 0.72, metallic: 0.96, clearcoat: 0.65, smoothness: 0.88 },
  },
  {
    id: 'rosegold',
    group: 'metal',
    labelZh: '玫瑰金',
    labelEn: 'Rose Gold',
    swatch: 'linear-gradient(135deg, #9a4f52, #f5c2b8 50%, #b5656b)',
    settings: { mode: 'foil', color: '#e4a698', glossiness: 0.84, metallic: 0.98, clearcoat: 0.85, smoothness: 0.95 },
  },
];

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.95, 0.76, 0.36];
  return [((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255];
}
