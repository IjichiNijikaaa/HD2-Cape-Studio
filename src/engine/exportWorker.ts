/**
 * Web Worker offloading BC3 DDS compression, LUT generation, Stingray packing,
 * and ZIP creation so the UI stays 100% responsive.
 */
import { buildBc3Texture } from './bc3Encoder';
import {
  buildCapeLutTexture,
  buildIdMasksTexture,
  buildMaterialLutTexture,
  type MaterialRowInput,
} from './lutBuilder';
import { buildStingrayTexture, createModZip, packCapePatch } from './stingrayPacker';

export interface ExportWorkerRequest {
  rgba: Uint8Array;
  atlasSize: 2048 | 4096;
  decalSheetId: string;
  capeLutId: string;
  materialLutId: string;
  materialLutRows?: number;
  materialLuts?: Array<{ id: string; rows: number }>;
  pbrRows: MaterialRowInput[];
  idMasksId?: string | null;
  idMasksIds?: string[];
  idMasksRgba?: Uint8Array | null;
  idMasksSize?: number;
}

export interface ExportWorkerProgress {
  type: 'progress';
  stage: 'bc3' | 'lut' | 'pack' | 'zip';
  percent: number;
}

export interface ExportWorkerDone {
  type: 'done';
  zipBytes: Uint8Array;
}

export interface ExportWorkerError {
  type: 'error';
  message: string;
}

const DECAL_UNK_ID = 0xa5ccafa7;
const ID_MASKS_UNK_ID = 0xa5ccafa7;

self.onmessage = (ev: MessageEvent<ExportWorkerRequest>) => {
  try {
    const {
      rgba,
      atlasSize,
      decalSheetId,
      capeLutId,
      materialLutId,
      materialLutRows = 5,
      materialLuts,
      pbrRows,
      idMasksId,
      idMasksIds,
      idMasksRgba,
      idMasksSize,
    } = ev.data;

    self.postMessage({ type: 'progress', stage: 'bc3', percent: 8 } satisfies ExportWorkerProgress);
    const decal = buildBc3Texture(rgba, atlasSize, atlasSize, (p) => {
      self.postMessage({
        type: 'progress',
        stage: 'bc3',
        percent: Math.round(10 + p * 68),
      } satisfies ExportWorkerProgress);
    });

    self.postMessage({ type: 'progress', stage: 'lut', percent: 82 } satisfies ExportWorkerProgress);
    const capeLut = buildCapeLutTexture([0.5, 0.5, 1.0, 1.0], [0.0, 0.0, 0.0, 1.0], [0.51, 1.0, 0.0, 2.0]);

    // Deduplicate MaterialLut entries (target first) and cache per row height (5 | 7 | 8)
    const rawMatLuts =
      materialLuts && materialLuts.length > 0
        ? materialLuts
        : [{ id: materialLutId, rows: materialLutRows }];
    const seenMatIds = new Set<string>();
    const matLutCache = new Map<number, ReturnType<typeof buildMaterialLutTexture>>();

    self.postMessage({ type: 'progress', stage: 'pack', percent: 90 } satisfies ExportWorkerProgress);
    const textures = [
      buildStingrayTexture(decalSheetId, decal.header148, decal.gpuData, DECAL_UNK_ID),
      buildStingrayTexture(capeLutId, capeLut.header148, capeLut.gpuData, 0),
    ];

    for (const m of rawMatLuts) {
      if (!m.id || seenMatIds.has(m.id)) continue;
      seenMatIds.add(m.id);
      const rKey = m.rows === 7 || m.rows === 8 ? m.rows : 5;
      let built = matLutCache.get(rKey);
      if (!built) {
        built = buildMaterialLutTexture(pbrRows, rKey);
        matLutCache.set(rKey, built);
      }
      textures.push(buildStingrayTexture(m.id, built.header148, built.gpuData, 0));
    }

    // Deduplicate IdMasksArray entries and share the built RGBA8 mip chain across linked siblings
    const rawMaskIds =
      idMasksIds && idMasksIds.length > 0 ? idMasksIds : idMasksId ? [idMasksId] : [];
    const uniqueMaskIds = Array.from(new Set(rawMaskIds.filter((id): id is string => Boolean(id))));
    if (uniqueMaskIds.length > 0 && idMasksRgba && idMasksSize) {
      const idMask = buildIdMasksTexture(idMasksRgba, idMasksSize);
      for (const maskId of uniqueMaskIds) {
        textures.push(buildStingrayTexture(maskId, idMask.header148, idMask.gpuData, ID_MASKS_UNK_ID));
      }
    }

    const { tocBytes, gpuBytes, streamBytes } = packCapePatch(textures);

    self.postMessage({ type: 'progress', stage: 'zip', percent: 95 } satisfies ExportWorkerProgress);
    const zipBytes = createModZip(tocBytes, gpuBytes, streamBytes);

    (self as unknown as Worker).postMessage(
      {
        type: 'done',
        zipBytes,
      } satisfies ExportWorkerDone,
      [zipBytes.buffer]
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies ExportWorkerError);
  }
};
