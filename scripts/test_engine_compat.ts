/**
 * Standalone sanity test for the pure-TypeScript Helldivers 2 patch engine.
 * Generates a full 2048x2048 BC3 DecalSheet + 16x5 CapeLut + 23x5 MaterialLut + 512x512 IdMasksArray
 * into the system temp directory and checks output archive sizes.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { buildBc3Texture } from '../src/engine/bc3Encoder';
import {
  buildCapeLutTexture,
  buildIdMasksTexture,
  buildMaterialLutTexture,
  materialParamsToRow23x4,
} from '../src/engine/lutBuilder';
import {
  ARCHIVE_HASH,
  buildStingrayTexture,
  createModZip,
  packCapePatch,
} from '../src/engine/stingrayPacker';

const OUT_DIR = path.join(os.tmpdir(), 'hd2_cape_studio_engine_test');
fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. 2048x2048 RGBA test image with solid background + Alpha=0 gold cutout stripe
const size = 2048;
const rgba = new Uint8Array(size * size * 4);
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const isCutout = x > 900 && x < 1148 && y > 800 && y < 1248;
    rgba[i] = isCutout ? 245 : 30;
    rgba[i + 1] = isCutout ? 200 : 45;
    rgba[i + 2] = isCutout ? 90 : 80;
    rgba[i + 3] = isCutout ? 0 : 255;
  }
}

const t0 = Date.now();
const decal = buildBc3Texture(rgba, size, size);
console.log(`BC3 2048x2048 encoded in ${Date.now() - t0}ms | mips=${decal.mipCount} | gpuSz=${decal.gpuData.length}`);
if (decal.gpuData.length !== 5592432) {
  throw new Error(`Expected 5,592,432B BC3 payload, got ${decal.gpuData.length}`);
}

const capeLut = buildCapeLutTexture([0.5, 0.5, 1.0, 1.0], [0, 0, 0, 1], [0.51, 1.0, 0, 2.0]);
const matteInput = { colorRgb: [1.0, 1.0, 1.0] as [number, number, number], glossiness: 0.12, metallic: 0.0, clearcoat: 0.0, smoothness: 0.2 };
const goldInput = { colorRgb: [0.9, 0.65, 0.11] as [number, number, number], glossiness: 0.9, metallic: 1.0, clearcoat: 1.0, smoothness: 1.0 };

const r0 = materialParamsToRow23x4(matteInput);
const r1 = materialParamsToRow23x4(goldInput);
if (Math.abs(r0[1 * 4 + 0] - 16.0) > 0.01) throw new Error(`Expected matte c1.x=16, got ${r0[4]}`);
if (!(r0[10 * 4 + 0] > 0.8)) throw new Error(`Expected matte c10.x>0.8, got ${r0[40]}`);
if (r0[12 * 4 + 0] !== 0) throw new Error(`Expected matte c12.x=0, got ${r0[48]}`);
if (r0[22 * 4 + 1] !== 0) throw new Error(`Expected matte c22.y=0, got ${r0[89]}`);
if (Math.abs(r1[1 * 4 + 3] - -10.0) > 0.01) throw new Error(`Expected gold c1.w=-10, got ${r1[7]}`);
if (!(r1[10 * 4 + 0] < 0.25)) throw new Error(`Expected gold c10.x<0.25, got ${r1[40]}`);
if (!(r1[12 * 4 + 0] > 0.99)) throw new Error(`Expected gold c12.x>0.99, got ${r1[48]}`);
if (r1[22 * 4 + 1] !== 1.0) throw new Error(`Expected gold c22.y=1, got ${r1[89]}`);

const matLut = buildMaterialLutTexture([matteInput, goldInput]);
// Decode float16 back lining row (r4) and verify it inherits matte white cloth r0, NOT gold foil r1
const f16ToF32 = (h: number): number => {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  if (e === 0x1f) return f ? NaN : (s ? -1 : 1) * Infinity;
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
};
const matDv = new DataView(matLut.gpuData.buffer, matLut.gpuData.byteOffset, matLut.gpuData.byteLength);
const readMatCell = (row: number, col: number, ch = 0) => f16ToF32(matDv.getUint16(((row * 23 + col) * 4 + ch) * 2, true));
if (!(readMatCell(0, 12) === 0 && readMatCell(0, 10) >= 0.80)) {
  throw new Error(`Expected r0 matte cloth, got metal=${readMatCell(0, 12)} rough=${readMatCell(0, 10)}`);
}
if (!(readMatCell(1, 12) > 0.99 && readMatCell(1, 10) < 0.25)) {
  throw new Error(`Expected r1 gold foil, got metal=${readMatCell(1, 12)} rough=${readMatCell(1, 10)}`);
}
if (!(readMatCell(4, 12) === 0 && readMatCell(4, 10) >= 0.80 && readMatCell(4, 22, 1) === 0)) {
  throw new Error(`Expected r4 back lining to match r0 matte cloth, got metal=${readMatCell(4, 12)} rough=${readMatCell(4, 10)} cc=${readMatCell(4, 22, 1)}`);
}

// Twin-ribbon 512x512 IdMasksArray (RGB=0 on matte cloth, R=255 on gold stripe, A=255 on ribbons / 0 in center gap)
const maskSize = 512;
const idRgba = new Uint8Array(maskSize * maskSize * 4);
for (let y = 0; y < maskSize; y++) {
  const v = y / maskSize;
  for (let x = 0; x < maskSize; x++) {
    const u = x / maskSize;
    const i = (y * maskSize + x) * 4;
    const inShoulder = v >= 0.02 && v <= 0.16 && u >= 0.36 && u <= 0.64;
    const inLeftRibbon = v > 0.16 && v <= 0.96 && u >= 0.24 && u <= 0.42;
    const inRightRibbon = v > 0.16 && v <= 0.96 && u >= 0.58 && u <= 0.76;
    const isGoldStripe = inLeftRibbon && u >= 0.30 && u <= 0.36 && v >= 0.40 && v <= 0.60;
    idRgba[i] = isGoldStripe ? 255 : 0;
    idRgba[i + 1] = 0;
    idRgba[i + 2] = 0;
    idRgba[i + 3] = inShoulder || inLeftRibbon || inRightRibbon ? 255 : 0;
  }
}
const idMask = buildIdMasksTexture(idRgba, maskSize);

const { tocBytes, gpuBytes, streamBytes } = packCapePatch([
  buildStingrayTexture('16363889062290023588', decal.header148, decal.gpuData, 0xa5ccafa7),
  buildStingrayTexture('574415322990769774', capeLut.header148, capeLut.gpuData, 0),
  buildStingrayTexture('10594365431369339788', matLut.header148, matLut.gpuData, 0),
  buildStingrayTexture('4097631480574807593', idMask.header148, idMask.gpuData, 0xa5ccafa7),
]);

if (streamBytes.length !== 0 || tocBytes.length <= 72 || gpuBytes.length === 0) {
  throw new Error(`Invalid patch sizes: toc=${tocBytes.length} gpu=${gpuBytes.length} stream=${streamBytes.length}`);
}

const p0 = path.join(OUT_DIR, `${ARCHIVE_HASH}.patch_0`);
fs.writeFileSync(p0, tocBytes);
fs.writeFileSync(`${p0}.gpu_resources`, gpuBytes);
fs.writeFileSync(`${p0}.stream`, streamBytes);

const zipBytes = createModZip(tocBytes, gpuBytes, streamBytes);
if (zipBytes.length === 0) {
  throw new Error('ZIP output is empty');
}
const zipPath = path.join(OUT_DIR, 'ts_engine_test.zip');
fs.writeFileSync(zipPath, zipBytes);
console.log(`ZIP_OK ${zipPath} (${zipBytes.length.toLocaleString()} bytes)`);
