/**
 * Helldivers 2 CapeLut (16x5 f16), MaterialLut (23x5 f16), and IdMasksArray (RGBA8) builders.
 * Exact binary parity with verified Python scripts (build_stage1_routeD_calib.py / build_stage4_celestial_v2_4k_foil.py).
 */
import { float32ToFloat16 } from './float16';
import {
  DXGI_R16G16B16A16_FLOAT,
  DXGI_R8G8B8A8_UNORM,
  buildDdsHeader,
} from './bc3Encoder';

export type Vec4 = [number, number, number, number];

export interface MaterialRowInput {
  colorRgb: [number, number, number]; // 0..1 linear-ish sRGB
  glossiness: number;                 // 0..1 (0 = rough matte, 1 = mirror smooth)
  metallic: number;                   // 0..1 (0 = cloth/dielectric, 1 = pure metal)
  clearcoat: number;                  // 0..1 (0 = none, 1 = high lacquer sheen)
  smoothness: number;                 // 0..1 (0 = burlap weave, 1 = flat smooth)
}

function packFloat16MipChain(mip0: Float32Array, width: number, height: number): Uint8Array {
  const levels: Uint16Array[] = [];
  let cur = mip0;
  let cw = width;
  let ch = height;

  for (let lv = 0; lv < 5; lv++) {
    const u16 = new Uint16Array(cur.length);
    for (let i = 0; i < cur.length; i++) {
      u16[i] = float32ToFloat16(cur[i]);
    }
    levels.push(u16);
    if (cw === 1 && ch === 1) break;
    const nw = Math.max(1, cw >>> 1);
    const nh = Math.max(1, ch >>> 1);
    const nxt = new Float32Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) {
      const y0 = y * 2;
      const y1 = ch > 1 ? Math.min(ch, y0 + 2) : 1;
      for (let x = 0; x < nw; x++) {
        const x0 = x * 2;
        const x1 = cw > 1 ? Math.min(cw, x0 + 2) : 1;
        const count = (y1 - y0) * (x1 - x0);
        let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
        for (let yy = y0; yy < y1; yy++) {
          for (let xx = x0; xx < x1; xx++) {
            const idx = (yy * cw + xx) * 4;
            s0 += cur[idx];
            s1 += cur[idx + 1];
            s2 += cur[idx + 2];
            s3 += cur[idx + 3];
          }
        }
        const oi = (y * nw + x) * 4;
        nxt[oi] = s0 / count;
        nxt[oi + 1] = s1 / count;
        nxt[oi + 2] = s2 / count;
        nxt[oi + 3] = s3 / count;
      }
    }
    cur = nxt;
    cw = nw;
    ch = nh;
  }

  let totalBytes = 0;
  for (const lv of levels) totalBytes += lv.byteLength;
  const out = new Uint8Array(totalBytes);
  let off = 0;
  const dv = new DataView(out.buffer);
  for (const lv of levels) {
    for (let i = 0; i < lv.length; i++) {
      dv.setUint16(off, lv[i], true);
      off += 2;
    }
  }
  return out;
}

/**
 * Builds exact 16x5 R16G16B16A16_FLOAT (dxgi=10, m=5, gsz=824) CapeLut texture.
 * Verified 1:1 native UV defaults: c4=(0.5,0.5,1.0,1.0), c5=(0,0,0,1.0), c6=(0.51,1.0,0,2.0).
 */
export function buildCapeLutTexture(
  c4: Vec4 = [0.5, 0.5, 1.0, 1.0],
  c5: Vec4 = [0.0, 0.0, 0.0, 1.0],
  c6: Vec4 = [0.51, 1.0, 0.0, 2.0]
): { header148: Uint8Array; gpuData: Uint8Array } {
  const row = new Float32Array(16 * 4);
  row.set(c4, 4 * 4);
  row.set(c5, 5 * 4);
  row.set(c6, 6 * 4);

  const mip0 = new Float32Array(5 * 16 * 4);
  for (let r = 0; r < 5; r++) {
    mip0.set(row, r * 16 * 4);
  }
  const gpuData = packFloat16MipChain(mip0, 16, 5);
  if (gpuData.length !== 824) {
    throw new Error(`Expected 824B CapeLut payload, got ${gpuData.length}B`);
  }
  const header148 = buildDdsHeader(16, 5, 5, DXGI_R16G16B16A16_FLOAT, 0x21007);
  return { header148, gpuData };
}

/**
 * Converts a user-friendly PBR slider set into a verified 23x4 Helldivers 2 MaterialLut row,
 * smoothly interpolating between Arrowhead's vanilla matte woven fabric (镀金羽毛笔 r0 / 群星与选举 r1)
 * and vanilla 24K mirror-polished gold foil (镀金羽毛笔 r2).
 */
export function materialParamsToRow23x4(p: MaterialRowInput): Float32Array {
  const [cr, cg, cb] = p.colorRgb;
  const g = Math.max(0, Math.min(1, p.glossiness));
  const m = Math.max(0, Math.min(1, p.metallic));
  const cc = Math.max(0, Math.min(1, p.clearcoat));
  const sm = Math.max(0, Math.min(1, p.smoothness));

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mb = m; // 0 = matte woven cloth, 1 = pure metallic foil

  // Roughness: 0.96 (rough matte cloth) -> 0.14 (mirror polish)
  const roughness = 0.96 - g * 0.82;
  // Metallic: 0.0 -> 0.996 (engine pure metallic)
  const metallic = m * 0.996;
  // Weave tile & amplitude: 16.0/1.0 on rough cloth, suppressed on smooth/metal
  const weaveTile = lerp(16.0, 0.0, mb);
  const weaveAmp = Math.max(0, 1.0 - sm) * (1.0 - mb);
  const weaveSupp = -10.0 * Math.max(mb, Math.max(0, (sm - 0.35) / 0.65));

  const row = new Float32Array(23 * 4);
  const setCol = (idx: number, v: Vec4) => row.set(v, idx * 4);

  setCol(0, [cr, cg, cb, 1.0 - mb]);
  setCol(1, [weaveTile, weaveAmp, 0.0, weaveSupp]);
  setCol(2, [cr * 0.65, cg * 0.65, cb * 0.65, 0.0]);
  setCol(3, [0.0, lerp(0.0, 0.6, mb), lerp(0.0, 1.0, mb), lerp(10.0, 2.0, mb)]);
  setCol(4, [lerp(2.0, 10.0, mb), 0.0, lerp(2.0, 10.0, mb), lerp(0.0, -1.05, mb)]);
  setCol(5, [Math.min(1, cr * 0.95 + 0.05), Math.min(1, cg * 0.95 + 0.05), Math.min(1, cb * 0.95 + 0.05), mb]);
  setCol(6, [Math.min(1, cr * 0.90 + 0.05), Math.min(1, cg * 0.90 + 0.05), Math.min(1, cb * 0.90 + 0.05), mb]);
  setCol(7, [0.0, 0.0, 0.0, 0.0]);
  setCol(8, [0.0, lerp(0.1, 0.0, mb), lerp(0.25, 0.0, mb), 0.5]);
  setCol(9, [lerp(2.0, -0.2, mb), lerp(0.3, 0.25, mb), lerp(0.2, 0.75, mb), lerp(0.2, 0.75, mb)]);
  setCol(10, [roughness, 0.0, 0.0, 0.0]);
  setCol(11, [0.0, 0.0, 0.0, 0.0]);
  setCol(12, [metallic, 0.0, 0.0, lerp(0.2, 0.0, mb)]);
  setCol(13, [0.0, lerp(0.3, 0.0, mb), lerp(0.0, 0.25, mb), lerp(0.0, 0.52, mb)]);
  setCol(14, [lerp(0.0, 0.06, mb), 0.0, lerp(0.0, -0.2, mb), lerp(0.0, 0.36, mb)]);
  setCol(15, [0.0, lerp(0.0, 0.05, mb), lerp(0.0, -0.2, mb), lerp(0.0, 0.26, mb)]);
  setCol(16, [0.0, 0.0, 0.0, 0.0]);
  setCol(17, [0.0, 0.0, 0.0, 0.0]);
  setCol(18, [0.0, 0.0, 0.0, 0.0]);
  setCol(19, [0.0, 0.0, 0.0, 0.0]);
  setCol(20, [0.0, 0.0, 0.0, 0.0]);
  setCol(21, [0.0, 0.0, 0.0, -1.0]);
  setCol(22, [3.0, cc, 0.65 * cc, 0.5]);
  return row;
}

/**
 * Builds exact 23xN R16G16B16A16_FLOAT (dxgi=10, m=5) MaterialLut texture.
 * Supports vanilla HD2 cape heights: 23x5 (1,160B), 23x7 (1,616B), 23x8 (1,928B).
 */
export function buildMaterialLutTexture(
  rows: MaterialRowInput[],
  numRows = 5
): {
  header148: Uint8Array;
  gpuData: Uint8Array;
} {
  if (rows.length === 0) {
    throw new Error('At least 1 MaterialLut row is required');
  }
  const h = numRows === 7 || numRows === 8 ? numRows : 5;
  const mip0 = new Float32Array(h * 23 * 4);
  for (let r = 0; r < h; r++) {
    // r0..r3 = front IdMasksArray slots (RGB=000/R/G/B); r4+ = cape back lining & unused rows -> always base cloth r0
    const src = r < 4 && r < rows.length ? rows[r] : rows[0];
    mip0.set(materialParamsToRow23x4(src), r * 23 * 4);
  }
  const gpuData = packFloat16MipChain(mip0, 23, h);
  const header148 = buildDdsHeader(23, h, 5, DXGI_R16G16B16A16_FLOAT, 0x21007);
  return { header148, gpuData };
}

/**
 * Downsamples an IdMasksArray RGBA8 level by 2x while preserving thin metallic hairlines:
 *   - A (cutout silhouette) stays smoothly box-averaged
 *   - R/G/B snap to 255 if the winning channel average is >= 128 (>=2 of 4 source texels),
 *     otherwise keep the exact average (0 stays strictly 0 — zero outward bloat).
 */
function downsampleIdMask2x(
  src: Uint8Array,
  w: number,
  h: number
): { data: Uint8Array; w: number; h: number } {
  const nw = Math.max(1, w >>> 1);
  const nh = Math.max(1, h >>> 1);
  const out = new Uint8Array(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy0 = y * 2;
    const sy1 = Math.min(h - 1, sy0 + 1);
    for (let x = 0; x < nw; x++) {
      const sx0 = x * 2;
      const sx1 = Math.min(w - 1, sx0 + 1);
      const i00 = (sy0 * w + sx0) << 2;
      const i10 = (sy0 * w + sx1) << 2;
      const i01 = (sy1 * w + sx0) << 2;
      const i11 = (sy1 * w + sx1) << 2;
      const avgR = (src[i00] + src[i10] + src[i01] + src[i11] + 2) >>> 2;
      const avgG = (src[i00 + 1] + src[i10 + 1] + src[i01 + 1] + src[i11 + 1] + 2) >>> 2;
      const avgB = (src[i00 + 2] + src[i10 + 2] + src[i01 + 2] + src[i11 + 2] + 2) >>> 2;
      const avgA = (src[i00 + 3] + src[i10 + 3] + src[i01 + 3] + src[i11 + 3] + 2) >>> 2;
      const oi = (y * nw + x) << 2;
      const maxAvg = avgR >= avgG ? (avgR >= avgB ? avgR : avgB) : avgG >= avgB ? avgG : avgB;
      if (maxAvg >= 128) {
        if (avgR >= avgG && avgR >= avgB) {
          out[oi] = 255;
          out[oi + 1] = 0;
          out[oi + 2] = 0;
        } else if (avgG >= avgR && avgG >= avgB) {
          out[oi] = 0;
          out[oi + 1] = 255;
          out[oi + 2] = 0;
        } else {
          out[oi] = 0;
          out[oi + 1] = 0;
          out[oi + 2] = 255;
        }
      } else {
        out[oi] = avgR;
        out[oi + 1] = avgG;
        out[oi + 2] = avgB;
      }
      out[oi + 3] = avgA;
    }
  }
  return { data: out, w: nw, h: nh };
}

/**
 * Builds an uncompressed RGBA8 (dxgi=28) IdMasksArray texture with full mip chain.
 */
export function buildIdMasksTexture(
  rgba: Uint8Array,
  size: number
): { header148: Uint8Array; gpuData: Uint8Array } {
  const mipCount = Math.floor(Math.log2(size)) + 1;
  const levels: Uint8Array[] = [];
  let cur = rgba;
  let cw = size;
  let ch = size;
  for (let m = 0; m < mipCount; m++) {
    levels.push(cur);
    if (m + 1 < mipCount) {
      const next = downsampleIdMask2x(cur, cw, ch);
      cur = next.data;
      cw = next.w;
      ch = next.h;
    }
  }
  let total = 0;
  for (const l of levels) total += l.length;
  const gpuData = new Uint8Array(total);
  let off = 0;
  for (const l of levels) {
    gpuData.set(l, off);
    off += l.length;
  }
  const header148 = buildDdsHeader(size, size, mipCount, DXGI_R8G8B8A8_UNORM, 0x21007);
  return { header148, gpuData };
}
