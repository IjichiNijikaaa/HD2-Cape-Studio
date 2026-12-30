import type { HemType } from './capes';

/** Normalized (u, v) in [0..1] x [0..1] matching Helldivers 2 bell-shaped cape UV layout. */
export const CAPE_ATLAS_BBOX = {
  "uMin": 0.0146,
  "uMax": 0.9844,
  "vMin": 0.0889,
  "vMax": 0.9731
};

export const CAPE_BELL_POLYGON: Array<[number, number]> = [
  [0.365, 0.024], [0.398, 0.008], [0.432, 0.032], [0.467, 0.062], [0.5, 0.075],
  [0.533, 0.062], [0.568, 0.032], [0.602, 0.008], [0.635, 0.024],
  [0.64, 0.083], [0.642, 0.125], [0.65, 0.167], [0.665, 0.208],
  [0.684, 0.25], [0.704, 0.292], [0.723, 0.333], [0.743, 0.375],
  [0.762, 0.417], [0.782, 0.458], [0.803, 0.5], [0.826, 0.542],
  [0.848, 0.583], [0.871, 0.625], [0.894, 0.667], [0.916, 0.708],
  [0.939, 0.75], [0.962, 0.792], [0.985, 0.835], [0.992, 0.865],
  [0.92, 0.905], [0.83, 0.942], [0.73, 0.968], [0.615, 0.986],
  [0.5, 0.992], [0.385, 0.986], [0.27, 0.968], [0.17, 0.942],
  [0.08, 0.905], [0.008, 0.865], [0.015, 0.835], [0.038, 0.792],
  [0.061, 0.75], [0.084, 0.708], [0.106, 0.667], [0.129, 0.625],
  [0.152, 0.583], [0.174, 0.542], [0.197, 0.5], [0.218, 0.458],
  [0.238, 0.417], [0.257, 0.375], [0.277, 0.333], [0.296, 0.292],
  [0.316, 0.25], [0.335, 0.208], [0.35, 0.167], [0.358, 0.125], [0.36, 0.083],
];

/** Verified front-facing golden zone inside the bell UV canvas (prevents off-center / oversized art). */
export const CAPE_GUIDES = {
  shoulderFoldV: 0.14,
  safeZone: { uMin: 0.27, uMax: 0.73, vMin: 0.16, vMax: 0.88 },
  /** Calibrated projection from bell canvas UV into 2048/4096 DecalSheet atlas (Route D). */
  atlasSafeX0: 353 / 2048,
  atlasSafeX1: 1683 / 2048,
  atlasSafeY0: 172 / 2048,
  atlasSafeY1: 1999 / 2048,
};

/** Exact calibrated native HD2 UV projection matching cape_uv_4088_mesh.json (u in [0.0151..0.9849], v in [0.0893..0.9736]). */
export const CAPE_EXPORT_UV_MAP = {
  wbMin: 0.008,
  wbSpan: 0.984,
  gameX0: 0.014,
  gameY0: 0.084,
  gameW: 0.972,
  gameH: 0.890,
} as const;

/** Optional hem cutout polygon (relative to canvas 0..1) for short vs long preview. */
export function getHemClipPolygon(hemType: HemType): Array<[number, number]> {
  if (hemType === 'short') {
    return CAPE_BELL_POLYGON.map(([u, v]) => [u, Math.min(v, 0.72)]);
  }
  return CAPE_BELL_POLYGON;
}
