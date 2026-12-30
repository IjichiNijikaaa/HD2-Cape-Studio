/**
 * Pure-TypeScript DX10 DDS header builder, box-filter mipmap generator,
 * and fast BC3 (DXT5, DXGI 77) 4x4 block compressor.
 */

export const DXGI_R16G16B16A16_FLOAT = 10;
export const DXGI_R8G8B8A8_UNORM = 28;
export const DXGI_BC3_UNORM = 77;

/**
 * Builds an exact 148-byte DX10 DDS header matching HD2 Stingray texture TocData[192:340].
 */
export function buildDdsHeader(
  width: number,
  height: number,
  mipCount: number,
  dxgiFormat: number,
  flags = 0x21007
): Uint8Array {
  const buf = new Uint8Array(148);
  const dv = new DataView(buf.buffer);
  // Magic "DDS "
  buf[0] = 0x44;
  buf[1] = 0x44;
  buf[2] = 0x53;
  buf[3] = 0x20;
  dv.setUint32(4, 124, true); // dwSize
  dv.setUint32(8, flags, true); // dwFlags
  dv.setUint32(12, height, true); // dwHeight
  dv.setUint32(16, width, true); // dwWidth
  dv.setUint32(20, 0, true); // dwPitchOrLinearSize
  dv.setUint32(24, 0, true); // dwDepth
  dv.setUint32(28, mipCount, true); // dwMipMapCount
  // dwReserved1[11] at 32..75 stays 0
  dv.setUint32(76, 32, true); // ddspf.dwSize
  dv.setUint32(80, 0x4, true); // ddspf.dwFlags (DDPF_FOURCC)
  // FourCC "DX10"
  buf[84] = 0x44;
  buf[85] = 0x58;
  buf[86] = 0x31;
  buf[87] = 0x30;
  // caps
  dv.setUint32(108, 0x401008, true); // dwCaps (COMPLEX | MIPMAP | TEXTURE)
  // DDS_HEADER_DXT10 at offset 128
  dv.setUint32(128, dxgiFormat, true);
  dv.setUint32(132, 3, true); // D3D10_RESOURCE_DIMENSION_TEXTURE2D
  dv.setUint32(136, 0, true); // miscFlag
  dv.setUint32(140, 1, true); // arraySize
  dv.setUint32(144, 0, true); // miscFlags2
  return buf;
}

function packRgb565(r: number, g: number, b: number): number {
  const r5 = Math.max(0, Math.min(31, (r + 4) >>> 3));
  const g6 = Math.max(0, Math.min(63, (g + 2) >>> 2));
  const b5 = Math.max(0, Math.min(31, (b + 4) >>> 3));
  return (r5 << 11) | (g6 << 5) | b5;
}

function unpackRgb565(c: number): [number, number, number] {
  const r5 = (c >>> 11) & 0x1f;
  const g6 = (c >>> 5) & 0x3f;
  const b5 = c & 0x1f;
  return [(r5 << 3) | (r5 >>> 2), (g6 << 2) | (g6 >>> 4), (b5 << 3) | (b5 >>> 2)];
}

/**
 * Encodes an RGBA8 image into BC3 (DXT5) blocks (16 bytes per 4x4 block).
 * Handles crisp 0/255 alpha edges cleanly for Helldivers 2 gold-foil cutouts.
 */
export function encodeBc3Level(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const bw = Math.max(1, (width + 3) >>> 2);
  const bh = Math.max(1, (height + 3) >>> 2);
  const out = new Uint8Array(bw * bh * 16);

  const blockR = new Int32Array(16);
  const blockG = new Int32Array(16);
  const blockB = new Int32Array(16);
  const blockA = new Int32Array(16);
  const alphaPal = new Int32Array(8);
  const palR = new Int32Array(4);
  const palG = new Int32Array(4);
  const palB = new Int32Array(4);

  let outOff = 0;

  for (let by = 0; by < bh; by++) {
    const py0 = by << 2;
    for (let bx = 0; bx < bw; bx++) {
      const px0 = bx << 2;

      let minA = 255, maxA = 0;
      let hasZeroOrFull = false;
      let minR = 255, minG = 255, minB = 255;
      let maxR = 0, maxG = 0, maxB = 0;

      for (let ty = 0; ty < 4; ty++) {
        const y = py0 + ty < height ? py0 + ty : height - 1;
        const rowBase = y * width;
        for (let tx = 0; tx < 4; tx++) {
          const x = px0 + tx < width ? px0 + tx : width - 1;
          const idx = (rowBase + x) << 2;
          const r = rgba[idx];
          const g = rgba[idx + 1];
          const b = rgba[idx + 2];
          const a = rgba[idx + 3];
          const p = (ty << 2) | tx;
          blockR[p] = r;
          blockG[p] = g;
          blockB[p] = b;
          blockA[p] = a;
          if (a < minA) minA = a;
          if (a > maxA) maxA = a;
          if (a === 0 || a === 255) hasZeroOrFull = true;
          if (r < minR) minR = r;
          if (g < minG) minG = g;
          if (b < minB) minB = b;
          if (r > maxR) maxR = r;
          if (g > maxG) maxG = g;
          if (b > maxB) maxB = b;
        }
      }

      // ---- Alpha block (8 bytes) ----
      let a0: number;
      let a1: number;
      if (minA === maxA) {
        out[outOff] = maxA;
        out[outOff + 1] = minA;
        out[outOff + 2] = 0;
        out[outOff + 3] = 0;
        out[outOff + 4] = 0;
        out[outOff + 5] = 0;
        out[outOff + 6] = 0;
        out[outOff + 7] = 0;
      } else {
        // Prefer 8-value mode (a0 > a1) when interior alpha exists; 6-value mode guarantees exact 0 & 255
        if (hasZeroOrFull && minA === 0 && maxA === 255) {
          a0 = 255;
          a1 = 0;
          alphaPal[0] = 255;
          alphaPal[1] = 0;
          alphaPal[2] = Math.round((6 * 255) / 7);
          alphaPal[3] = Math.round((5 * 255) / 7);
          alphaPal[4] = Math.round((4 * 255) / 7);
          alphaPal[5] = Math.round((3 * 255) / 7);
          alphaPal[6] = Math.round((2 * 255) / 7);
          alphaPal[7] = Math.round((1 * 255) / 7);
        } else {
          a0 = maxA;
          a1 = minA;
          alphaPal[0] = a0;
          alphaPal[1] = a1;
          for (let k = 1; k <= 6; k++) {
            alphaPal[k + 1] = Math.round(((7 - k) * a0 + k * a1) / 7);
          }
        }
        out[outOff] = a0;
        out[outOff + 1] = a1;

        let lo = 0; // bits 0..23
        let hi = 0; // bits 24..47
        for (let i = 0; i < 16; i++) {
          const av = blockA[i];
          let bestIdx = 0;
          let bestDist = Math.abs(av - alphaPal[0]);
          for (let k = 1; k < 8; k++) {
            const d = Math.abs(av - alphaPal[k]);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = k;
            }
          }
          const bitPos = i * 3;
          if (bitPos < 24) {
            lo |= bestIdx << bitPos;
            if (bitPos > 21) {
              hi |= bestIdx >>> (24 - bitPos);
            }
          } else {
            hi |= bestIdx << (bitPos - 24);
          }
        }
        out[outOff + 2] = lo & 0xff;
        out[outOff + 3] = (lo >>> 8) & 0xff;
        out[outOff + 4] = (lo >>> 16) & 0xff;
        out[outOff + 5] = hi & 0xff;
        out[outOff + 6] = (hi >>> 8) & 0xff;
        out[outOff + 7] = (hi >>> 16) & 0xff;
      }

      // ---- Color block (8 bytes) ----
      // Diagonal inset heuristic improves average block accuracy
      const insetR = (maxR - minR) >>> 4;
      const insetG = (maxG - minG) >>> 4;
      const insetB = (maxB - minB) >>> 4;
      minR = Math.min(255, minR + insetR);
      minG = Math.min(255, minG + insetG);
      minB = Math.min(255, minB + insetB);
      maxR = Math.max(0, maxR - insetR);
      maxG = Math.max(0, maxG - insetG);
      maxB = Math.max(0, maxB - insetB);

      let c0 = packRgb565(maxR, maxG, maxB);
      let c1 = packRgb565(minR, minG, minB);
      if (c0 < c1) {
        const tmp = c0;
        c0 = c1;
        c1 = tmp;
      }

      out[outOff + 8] = c0 & 0xff;
      out[outOff + 9] = (c0 >>> 8) & 0xff;
      out[outOff + 10] = c1 & 0xff;
      out[outOff + 11] = (c1 >>> 8) & 0xff;

      let cBits = 0;
      if (c0 !== c1) {
        const [r0, g0, b0] = unpackRgb565(c0);
        const [r1, g1, b1] = unpackRgb565(c1);
        palR[0] = r0; palG[0] = g0; palB[0] = b0;
        palR[1] = r1; palG[1] = g1; palB[1] = b1;
        palR[2] = (2 * r0 + r1 + 1) / 3;
        palG[2] = (2 * g0 + g1 + 1) / 3;
        palB[2] = (2 * b0 + b1 + 1) / 3;
        palR[3] = (r0 + 2 * r1 + 1) / 3;
        palG[3] = (g0 + 2 * g1 + 1) / 3;
        palB[3] = (b0 + 2 * b1 + 1) / 3;

        for (let i = 0; i < 16; i++) {
          const r = blockR[i];
          const g = blockG[i];
          const b = blockB[i];
          let bestIdx = 0;
          let bestD = 1e9;
          for (let k = 0; k < 4; k++) {
            const dr = r - palR[k];
            const dg = g - palG[k];
            const db = b - palB[k];
            // Perceptual weighting favors green
            const d = dr * dr * 2 + dg * dg * 4 + db * db;
            if (d < bestD) {
              bestD = d;
              bestIdx = k;
            }
          }
          cBits |= bestIdx << (i << 1);
        }
      }

      out[outOff + 12] = cBits & 0xff;
      out[outOff + 13] = (cBits >>> 8) & 0xff;
      out[outOff + 14] = (cBits >>> 16) & 0xff;
      out[outOff + 15] = (cBits >>> 24) & 0xff;

      outOff += 16;
    }
  }

  return out;
}

/** Downsamples an RGBA8 image by 2x using simple box averaging. */
export function downsample2x(src: Uint8Array, w: number, h: number): { data: Uint8Array; w: number; h: number } {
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
      const oi = (y * nw + x) << 2;
      out[oi] = (src[i00] + src[i10] + src[i01] + src[i11] + 2) >>> 2;
      out[oi + 1] = (src[i00 + 1] + src[i10 + 1] + src[i01 + 1] + src[i11 + 1] + 2) >>> 2;
      out[oi + 2] = (src[i00 + 2] + src[i10 + 2] + src[i01 + 2] + src[i11 + 2] + 2) >>> 2;
      out[oi + 3] = (src[i00 + 3] + src[i10 + 3] + src[i01 + 3] + src[i11 + 3] + 2) >>> 2;
    }
  }
  return { data: out, w: nw, h: nh };
}

/**
 * Generates a full BC3_UNORM (dxgi=77) texture matching Helldivers 2 mipmap counts:
 *   2048x2048 -> 12 mips (2048 down to 1? Wait: texconv stops at 1x1=12, HD2 uses m=12 -> 5,592,432B)
 *   4096x4096 -> 13 mips (22,369,648B)
 */
export function buildBc3Texture(
  rgba: Uint8Array,
  width: number,
  height: number,
  onProgress?: (pct: number) => void
): { header148: Uint8Array; gpuData: Uint8Array; mipCount: number } {
  const maxMips = width === 4096 ? 13 : width === 2048 ? 12 : Math.floor(Math.log2(Math.max(width, height))) + 1;
  const chunks: Uint8Array[] = [];
  let curData = rgba;
  let curW = width;
  let curH = height;

  for (let m = 0; m < maxMips; m++) {
    chunks.push(encodeBc3Level(curData, curW, curH));
    onProgress?.(Math.min(1, (m === 0 ? 0.72 : 0.72 + (m / maxMips) * 0.28)));
    if (m + 1 < maxMips) {
      const next = downsample2x(curData, curW, curH);
      curData = next.data;
      curW = next.w;
      curH = next.h;
    }
  }

  let total = 0;
  for (const c of chunks) total += c.length;
  const gpuData = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    gpuData.set(c, off);
    off += c.length;
  }

  const header148 = buildDdsHeader(width, height, maxMips, DXGI_BC3_UNORM, 0x21007);
  return { header148, gpuData, mipCount: maxMips };
}
