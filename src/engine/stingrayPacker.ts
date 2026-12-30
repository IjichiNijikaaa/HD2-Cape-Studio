/**
 * Exact TypeScript port of Helldivers 2 Stingray patch archive packer (9ba626afa44a3aa3.patch_0).
 * Uses BigInt for all 64-bit FileIDs / TypeIDs so zero precision is lost above 2^53.
 */
import { zipSync } from 'fflate';

export const ARCHIVE_HASH = '9ba626afa44a3aa3';
export const TOC_MAGIC = 0xf0000011;
export const TEX_TYPE_ID = 0xcd4238c6a0c69e32n;

// Exact 56-byte unk4Data extracted from verified working Helldivers 2 patches
const TOC_UNK4_HEX =
  'ce09f5f4000000006080ef17b8b9dd79' +
  '009b470300000000008f660000000000' +
  '00000000000000000000000000000000' +
  '0000000000000000';

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

const TOC_UNK4_DATA = hexToBytes(TOC_UNK4_HEX);

export interface PackedTextureEntry {
  fileId: bigint;
  tocData: Uint8Array; // exact 340 bytes
  gpuData: Uint8Array; // DDS payload (without 148-byte header)
}

/**
 * Builds the exact 340-byte Stingray texture TocData:
 *   [unkId u32, 0 u32, 0xFFFFFFFF u32] + 180 zero bytes + 148-byte DX10 DDS header
 */
export function buildStingrayTexture(
  fileId: string | bigint,
  header148: Uint8Array,
  gpuData: Uint8Array,
  unkId: number
): PackedTextureEntry {
  if (header148.length !== 148) {
    throw new Error(`Expected 148-byte DDS header, got ${header148.length}`);
  }
  const tocData = new Uint8Array(340);
  const dv = new DataView(tocData.buffer);
  dv.setUint32(0, unkId >>> 0, true);
  dv.setUint32(4, 0, true);
  dv.setUint32(8, 0xffffffff, true);
  // Bytes 12..191 are zeroed mipmap slots
  tocData.set(header148, 192);
  return {
    fileId: typeof fileId === 'bigint' ? fileId : BigInt(fileId),
    tocData,
    gpuData,
  };
}

function pad64(n: number): number {
  const rem = n & 63;
  return rem === 0 ? 0 : 64 - rem;
}

/**
 * Packs texture entries into Stingray patch triplet:
 *   - 9ba626afa44a3aa3.patch_0 (TOC)
 *   - 9ba626afa44a3aa3.patch_0.gpu_resources (64-byte aligned payloads)
 *   - 9ba626afa44a3aa3.patch_0.stream (0 bytes)
 */
export function packCapePatch(textures: PackedTextureEntry[]): {
  tocBytes: Uint8Array;
  gpuBytes: Uint8Array;
  streamBytes: Uint8Array;
} {
  const numTypes = 1;
  const numFiles = textures.length;
  const tocHeaderSize = 72;
  const typeEntrySize = 32;
  const fileEntrySize = 80;
  const dataStart = tocHeaderSize + typeEntrySize * numTypes + fileEntrySize * numFiles;

  // Compute TOC data offsets and GPU 64-byte aligned offsets
  let tocCursor = dataStart;
  let gpuCursor = 0;
  const layout = textures.map((t) => {
    const tOff = tocCursor;
    const tSz = t.tocData.length;
    tocCursor += tSz;

    const gPad = pad64(gpuCursor);
    gpuCursor += gPad;
    const gOff = gpuCursor;
    const gSz = t.gpuData.length;
    gpuCursor += gSz;
    return { t, tOff, tSz, gOff, gSz };
  });

  const tocBytes = new Uint8Array(tocCursor);
  const tdv = new DataView(tocBytes.buffer);

  // TocHeader (72 bytes)
  tdv.setUint32(0, TOC_MAGIC, true);
  tdv.setUint32(4, numTypes, true);
  tdv.setUint32(8, numFiles, true);
  tdv.setUint32(12, 0, true);
  tocBytes.set(TOC_UNK4_DATA, 16);

  // TocFileType (32 bytes at offset 72)
  tdv.setBigUint64(72, 0n, true);
  tdv.setBigUint64(80, TEX_TYPE_ID, true);
  tdv.setBigUint64(88, BigInt(numFiles), true);
  tdv.setUint32(96, 16, true);
  tdv.setUint32(100, 64, true);

  // TocEntries (80 bytes each starting at offset 104)
  // EntryIndex MUST be 1-based (1..numFiles)
  let eOff = 104;
  for (let i = 0; i < layout.length; i++) {
    const item = layout[i];
    tdv.setBigUint64(eOff, item.t.fileId, true);
    tdv.setBigUint64(eOff + 8, TEX_TYPE_ID, true);
    tdv.setBigUint64(eOff + 16, BigInt(item.tOff), true);
    tdv.setBigUint64(eOff + 24, 0n, true); // streamOff
    tdv.setBigUint64(eOff + 32, BigInt(item.gOff), true);
    tdv.setBigUint64(eOff + 40, 0n, true);
    tdv.setBigUint64(eOff + 48, 0n, true);
    tdv.setUint32(eOff + 56, item.tSz, true);
    tdv.setUint32(eOff + 60, 0, true); // streamSz
    tdv.setUint32(eOff + 64, item.gSz, true);
    tdv.setUint32(eOff + 68, 16, true); // unk3
    tdv.setUint32(eOff + 72, 64, true); // unk4
    tdv.setUint32(eOff + 76, i + 1, true); // 1-based EntryIndex!
    eOff += 80;

    tocBytes.set(item.t.tocData, item.tOff);
  }

  // GPU buffer with 64-byte alignment
  const gpuBytes = new Uint8Array(gpuCursor);
  for (const item of layout) {
    gpuBytes.set(item.t.gpuData, item.gOff);
  }

  return {
    tocBytes,
    gpuBytes,
    streamBytes: new Uint8Array(0),
  };
}

/** Packages patch triplet into a flat HD2 Mod Manager-ready ZIP archive. */
export function createModZip(
  tocBytes: Uint8Array,
  gpuBytes: Uint8Array,
  streamBytes: Uint8Array
): Uint8Array {
  return zipSync(
    {
      [`${ARCHIVE_HASH}.patch_0`]: tocBytes,
      [`${ARCHIVE_HASH}.patch_0.gpu_resources`]: gpuBytes,
      [`${ARCHIVE_HASH}.patch_0.stream`]: streamBytes,
    },
    { level: 6 }
  );
}
