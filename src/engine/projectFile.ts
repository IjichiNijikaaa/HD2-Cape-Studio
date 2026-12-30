/**
 * Save & restore full HD2 Cape Studio project files (.hd2cape.json),
 * including matched capeId, export resolution, base cloth, all layers (embedded DataURLs),
 * and current cutout preset / brush strokes.
 */
import {
  DEFAULT_CLOTH_MATERIAL,
  DEFAULT_CUTOUT_STATE,
  type EditorState,
  type ExportResolution,
} from '../types/editor';

export interface Hd2CapeProjectFile {
  format: 'hd2-cape-studio-project';
  version: 1;
  savedAt: string;
  capeId: string;
  resolution: ExportResolution;
  editor: EditorState;
}

export function formatDateTag(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, '_').trim();
}

export function serializeProject(
  capeId: string,
  resolution: ExportResolution,
  editor: EditorState
): string {
  const payload: Hd2CapeProjectFile = {
    format: 'hd2-cape-studio-project',
    version: 1,
    savedAt: new Date().toISOString(),
    capeId,
    resolution,
    editor,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseProjectFile(jsonText: string): Hd2CapeProjectFile {
  const parsed = JSON.parse(jsonText) as Partial<Hd2CapeProjectFile>;
  if (
    !parsed ||
    parsed.format !== 'hd2-cape-studio-project' ||
    typeof parsed.capeId !== 'string' ||
    !parsed.editor ||
    !parsed.editor.base ||
    !Array.isArray(parsed.editor.layers)
  ) {
    throw new Error('Invalid HD2 Cape Studio project file');
  }

  const rawBase = parsed.editor.base;
  const baseColor = typeof rawBase.color === 'string' ? rawBase.color : '#1b2434';
  const rawCutout = parsed.editor.cutout;

  return {
    format: 'hd2-cape-studio-project',
    version: 1,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    capeId: parsed.capeId,
    resolution: parsed.resolution === 4096 ? 4096 : 2048,
    editor: {
      base: {
        color: baseColor,
        locked: Boolean(rawBase.locked),
        material: {
          ...DEFAULT_CLOTH_MATERIAL,
          ...(rawBase.material ?? {}),
          color: rawBase.material?.color ?? baseColor,
        },
      },
      layers: parsed.editor.layers,
      cutout: {
        preset: rawCutout?.preset ?? DEFAULT_CUTOUT_STATE.preset,
        customMaskSrc: rawCutout?.customMaskSrc ?? null,
        strokes: Array.isArray(rawCutout?.strokes) ? rawCutout.strokes : [],
        modified: Boolean(rawCutout?.modified),
      },
    },
  };
}

export async function saveJsonFile(jsonText: string, defaultName: string): Promise<string | null> {
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const win = window as unknown as {
    showSaveFilePicker?: (opts: {
      suggestedName: string;
      types: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<{
      createWritable: () => Promise<{ write: (b: Blob) => Promise<void>; close: () => Promise<void> }>;
      name: string;
    }>;
  };

  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: defaultName,
        types: [
          {
            description: 'HD2 Cape Studio Project',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return handle.name;
    } catch {
      return null;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return defaultName;
}
