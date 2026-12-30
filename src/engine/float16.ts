/** IEEE 754 binary16 (half-float) conversion utilities for Helldivers 2 LUTs. */

const f32View = new Float32Array(1);
const u32View = new Uint32Array(f32View.buffer);

export function float32ToFloat16(val: number): number {
  f32View[0] = val;
  const x = u32View[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 127 + 15;
  let mant = x & 0x7fffff;

  if (exp <= 0) {
    if (exp < -10) return sign;
    mant |= 0x800000;
    const shift = 14 - exp;
    const halfMant = mant >>> shift;
    const roundBit = (mant >>> (shift - 1)) & 1;
    const sticky = (mant & ((1 << (shift - 1)) - 1)) !== 0 ? 1 : 0;
    return sign | (halfMant + (roundBit & (sticky | (halfMant & 1))));
  }
  if (exp >= 31) {
    return sign | 0x7c00;
  }
  const halfMant = mant >>> 13;
  const roundBit = (mant >>> 12) & 1;
  const sticky = (mant & 0xfff) !== 0 ? 1 : 0;
  let res = sign | (exp << 10) | halfMant;
  if (roundBit && (sticky || (halfMant & 1))) {
    res += 1;
  }
  return res & 0xffff;
}

export function float16ToFloat32(h: number): number {
  const sign = (h & 0x8000) << 16;
  const exp = (h >>> 10) & 0x1f;
  const mant = h & 0x3ff;

  if (exp === 0) {
    if (mant === 0) {
      u32View[0] = sign;
      return f32View[0];
    }
    let e = -14;
    let m = mant;
    while ((m & 0x400) === 0) {
      m <<= 1;
      e -= 1;
    }
    m &= 0x3ff;
    u32View[0] = sign | ((e + 127) << 23) | (m << 13);
    return f32View[0];
  }
  if (exp === 31) {
    u32View[0] = sign | 0x7f800000 | (mant << 13);
    return f32View[0];
  }
  u32View[0] = sign | ((exp - 15 + 127) << 23) | (mant << 13);
  return f32View[0];
}
