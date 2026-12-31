import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { CAPES, type CapeDefinition } from './data/capes';
import type { DecalPreset } from './data/decalPresets';
import { DEFAULT_TEXT_FONT } from './data/fonts';
import type { VanillaDecal } from './data/vanillaDecals';
import { CAPE_GUIDES } from './data/capeSilhouette';
import { CUTOUT_PRESETS, shouldExportIdMasks } from './data/cutoutPresets';
import {
  DEFAULT_BASE_COLOR,
  DEFAULT_CLOTH_MATERIAL,
  DEFAULT_CUTOUT_STATE,
  type BaseLayer,
  type CutoutBrushSettings,
  type CutoutPresetId,
  type CutoutState,
  type CutoutStroke,
  type EditorMode,
  type EditorState,
  type ExportResolution,
  type Layer,
  type Locale,
  type MaterialSettings,
} from './types/editor';
import { TRANSLATIONS } from './i18n/translations';
import { TopBar } from './components/TopBar';
import { CapeCatalog } from './components/CapeCatalog';
import { LeftSidebar } from './components/LeftSidebar';
import { CapeCanvas } from './components/CapeCanvas';
import { RightInspector } from './components/RightInspector';
import {
  getCachedImageSync,
  loadCachedImage,
  renderExportDecalSheet,
  renderExportIdMasksRgba,
  sampleImageDominantHex,
} from './engine/canvasRenderer';
import {
  formatDateTag,
  parseProjectFile,
  sanitizeFileName,
  saveJsonFile,
  serializeProject,
} from './engine/projectFile';
import type {
  ExportWorkerDone,
  ExportWorkerError,
  ExportWorkerProgress,
} from './engine/exportWorker';

function makeBaseState(defaultColor: string): EditorState {
  return {
    base: {
      color: defaultColor,
      locked: false,
      material: { ...DEFAULT_CLOTH_MATERIAL, color: defaultColor },
    },
    layers: [],
    cutout: { ...DEFAULT_CUTOUT_STATE, strokes: [] },
  };
}

function makeId() {
  return `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

async function saveZipBytes(bytes: Uint8Array, defaultName: string): Promise<string> {
  const blob = new Blob([bytes as BlobPart], { type: 'application/zip' });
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
    const handle = await win.showSaveFilePicker({
      suggestedName: defaultName,
      types: [{ description: 'Helldivers 2 Mod ZIP', accept: { 'application/zip': ['.zip'] } }],
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return handle.name;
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

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('hd2_cape_studio_locale');
    return saved === 'en' ? 'en' : 'zh';
  });
  const t = TRANSLATIONS[locale];

  const [selectedCape, setSelectedCape] = useState<CapeDefinition | null>(null);
  const [editor, setEditor] = useState<EditorState>(() => makeBaseState(DEFAULT_BASE_COLOR));
  // Empty array = Cape Base selected; length 1 = single layer; length > 1 = multi-select
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectionAnchorIdRef = useRef<string | null>(null);
  const [clipboard, setClipboard] = useState<Layer[]>([]);
  const [showGuides, setShowGuides] = useState(true);
  const [resolution, setResolution] = useState<ExportResolution>(() => {
    const saved = localStorage.getItem('hd2_cape_studio_resolution');
    return saved === '4096' ? 4096 : 2048;
  });
  const [editorMode, setEditorMode] = useState<EditorMode>('design');
  const [brush, setBrush] = useState<CutoutBrushSettings>({
    tool: 'erase',
    size: 0.06,
    symmetryX: true,
  });

  const exportableCapes = useMemo(() => CAPES.filter((c) => c.exportable), []);
  const cutoutExportableCapes = useMemo(
    () => CAPES.filter((c) => c.exportable && Boolean(c.idMasksId)),
    []
  );
  const [slotModalMode, setSlotModalMode] = useState<'none' | 'general' | 'cutout'>('none');
  const [fallbackSlotId, setFallbackSlotId] = useState(
    () => exportableCapes.find((c) => c.id === 'stars-and-suffrage')?.id ?? exportableCapes[0]?.id ?? ''
  );

  // Undo / Redo history (capped at 40)
  const historyRef = useRef<EditorState[]>([]);
  const futureRef = useRef<EditorState[]>([]);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  // Latest refs for keyboard shortcuts
  const editorRef = useRef(editor);
  editorRef.current = editor;
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const clipboardRef = useRef(clipboard);
  clipboardRef.current = clipboard;
  const editorModeRef = useRef(editorMode);
  editorModeRef.current = editorMode;
  const selectedCapeRef = useRef(selectedCape);
  selectedCapeRef.current = selectedCape;
  const resolutionRef = useRef(resolution);
  resolutionRef.current = resolution;
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const [exportState, setExportState] = useState<{
    active: boolean;
    percent: number;
    stage: string;
    doneFile?: string;
    error?: string;
  }>({ active: false, percent: 0, stage: '' });

  const handleLocaleChange = (loc: Locale) => {
    setLocale(loc);
    localStorage.setItem('hd2_cape_studio_locale', loc);
  };

  const handleResolutionChange = (r: ExportResolution) => {
    setResolution(r);
    localStorage.setItem('hd2_cape_studio_resolution', String(r));
  };

  const syncHistoryMeta = () => {
    setHistoryMeta({
      canUndo: historyRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
    });
  };

  const commitState = useCallback((next: EditorState) => {
    setEditor((prev) => {
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (historyRef.current.length === 0) return;
    const prev = historyRef.current.pop()!;
    setEditor((cur) => {
      futureRef.current.push(structuredClone(cur));
      syncHistoryMeta();
      return prev;
    });
    setSelectedIds((ids) => ids.filter((id) => prev.layers.some((l) => l.id === id)));
  }, []);

  const handleRedo = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const next = futureRef.current.pop()!;
    setEditor((cur) => {
      historyRef.current.push(structuredClone(cur));
      syncHistoryMeta();
      return next;
    });
    setSelectedIds((ids) => ids.filter((id) => next.layers.some((l) => l.id === id)));
  }, []);

  // Save cape-agnostic project (.hd2cape.json) so any layout can be applied to any cape
  const handleSaveProject = useCallback(async () => {
    const json = serializeProject(resolutionRef.current, editorRef.current);
    const prefix = localeRef.current === 'zh' ? '披风工程' : 'HD2_Cape_Project';
    const name = `${prefix}_${formatDateTag()}.hd2cape.json`;
    await saveJsonFile(json, name);
  }, []);

  // Load saved project (.hd2cape.json) directly onto the currently selected cape
  const handleLoadProjectFile = useCallback(
    (file: File) => {
      const activeCape = selectedCapeRef.current;
      if (!activeCape) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const proj = parseProjectFile(String(reader.result ?? ''));
          const nextEditor: EditorState = {
            ...proj.editor,
            cutout: {
              ...proj.editor.cutout,
              modified: shouldExportIdMasks(proj.editor.cutout, activeCape.isVanillaFullBell),
            },
          };
          historyRef.current = [...historyRef.current.slice(-39), structuredClone(editorRef.current)];
          futureRef.current = [];
          syncHistoryMeta();
          setResolution(proj.resolution);
          localStorage.setItem('hd2_cape_studio_resolution', String(proj.resolution));
          setEditor(nextEditor);
          selectionAnchorIdRef.current = null;
          setSelectedIds([]);
          setEditorMode('design');
        } catch {
          setExportState({
            active: false,
            percent: 0,
            stage: '',
            error: t.projectLoadError,
          });
        }
      };
      reader.readAsText(file, 'utf-8');
    },
    [t.projectLoadError]
  );

  // Explorer-style multi-selection: plain click, Ctrl/Cmd toggle, Shift contiguous range
  const handleSelectLayer = useCallback(
    (id: string, opts: { ctrlKey: boolean; shiftKey: boolean }) => {
      const displayIds = [...editorRef.current.layers].reverse().map((l) => l.id);
      if (
        opts.shiftKey &&
        selectionAnchorIdRef.current &&
        displayIds.includes(selectionAnchorIdRef.current)
      ) {
        const a = displayIds.indexOf(selectionAnchorIdRef.current);
        const b = displayIds.indexOf(id);
        if (b >= 0) {
          const range = displayIds.slice(Math.min(a, b), Math.max(a, b) + 1);
          setSelectedIds((prev) =>
            opts.ctrlKey ? Array.from(new Set([...prev, ...range])) : range
          );
          return;
        }
      }
      if (opts.ctrlKey) {
        selectionAnchorIdRef.current = id;
        setSelectedIds((prev) =>
          prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
        return;
      }
      selectionAnchorIdRef.current = id;
      setSelectedIds([id]);
    },
    []
  );

  const handleSelectBase = useCallback(() => {
    selectionAnchorIdRef.current = null;
    setSelectedIds([]);
  }, []);

  // Strict lock-protected delete for single or multiple layers
  const handleDeleteLayers = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setEditor((prev) => {
      const idSet = new Set(ids);
      const deletable = prev.layers.filter((l) => idSet.has(l.id) && !l.locked);
      if (deletable.length === 0) return prev;
      const deleteSet = new Set(deletable.map((l) => l.id));
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      setSelectedIds((cur) => cur.filter((x) => !deleteSet.has(x)));
      return {
        ...prev,
        layers: prev.layers.filter((l) => !deleteSet.has(l.id)),
      };
    });
  }, []);

  const handleDeleteLayer = useCallback(
    (id: string) => handleDeleteLayers([id]),
    [handleDeleteLayers]
  );

  const handleCopySelected = useCallback(() => {
    const curIds = new Set(selectedIdsRef.current);
    if (curIds.size === 0) return;
    const copied = editorRef.current.layers
      .filter((l) => curIds.has(l.id))
      .map((l) => structuredClone(l));
    if (copied.length > 0) setClipboard(copied);
  }, []);

  const handleCutSelected = useCallback(() => {
    const curIds = new Set(selectedIdsRef.current);
    if (curIds.size === 0) return;
    const unlocked = editorRef.current.layers.filter((l) => curIds.has(l.id) && !l.locked);
    if (unlocked.length === 0) return;
    setClipboard(unlocked.map((l) => structuredClone(l)));
    handleDeleteLayers(unlocked.map((l) => l.id));
  }, [handleDeleteLayers]);

  const handlePasteClipboard = useCallback(() => {
    const clip = clipboardRef.current;
    if (clip.length === 0) return;
    const clones: Layer[] = clip.map((l) => ({
      ...structuredClone(l),
      id: makeId(),
      locked: false,
      x: Math.min(0.92, l.x + 0.025),
      y: Math.min(0.92, l.y + 0.025),
    }));
    setEditor((prev) => {
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return { ...prev, layers: [...prev.layers, ...clones] };
    });
    setSelectedIds(clones.map((c) => c.id));
  }, []);

  const handleDuplicateSelected = useCallback((ids?: string[]) => {
    const targetIds = new Set(ids ?? selectedIdsRef.current);
    if (targetIds.size === 0) return;
    const sources = editorRef.current.layers.filter((l) => targetIds.has(l.id));
    if (sources.length === 0) return;
    const copies: Layer[] = sources.map((l) => ({
      ...structuredClone(l),
      id: makeId(),
      locked: false,
      x: Math.min(0.92, l.x + 0.03),
      y: Math.min(0.92, l.y + 0.03),
    }));
    setEditor((prev) => {
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return { ...prev, layers: [...prev.layers, ...copies] };
    });
    setSelectedIds(copies.map((c) => c.id));
  }, []);

  const handleMirrorDuplicate = useCallback((id: string) => {
    const source = editorRef.current.layers.find((l) => l.id === id);
    if (!source) return;
    const mirrored: Layer = {
      ...structuredClone(source),
      id: makeId(),
      locked: false,
      x: Math.max(0.04, Math.min(0.96, +(1 - source.x).toFixed(4))),
      y: source.y,
      flipX: !source.flipX,
      rotation: source.rotation === 0 ? 0 : -source.rotation,
    };
    setEditor((prev) => {
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return { ...prev, layers: [...prev.layers, mirrored] };
    });
    setSelectedIds([mirrored.id]);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 's' && selectedCapeRef.current) {
        e.preventDefault();
        handleSaveProject();
      } else if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (mod && (key === 'y' || (e.shiftKey && key === 'z'))) {
        e.preventDefault();
        handleRedo();
      } else if (mod && key === 'c' && selectedIdsRef.current.length > 0) {
        e.preventDefault();
        handleCopySelected();
      } else if (mod && key === 'x' && selectedIdsRef.current.length > 0) {
        e.preventDefault();
        handleCutSelected();
      } else if (mod && key === 'v' && clipboardRef.current.length > 0) {
        e.preventDefault();
        handlePasteClipboard();
      } else if (mod && key === 'd' && selectedIdsRef.current.length > 0) {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (mod && key === 'a' && editorModeRef.current === 'design') {
        e.preventDefault();
        setSelectedIds(editorRef.current.layers.filter((l) => l.visible).map((l) => l.id));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdsRef.current.length > 0) {
        e.preventDefault();
        handleDeleteLayers(selectedIdsRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    handleSaveProject,
    handleUndo,
    handleRedo,
    handleCopySelected,
    handleCutSelected,
    handlePasteClipboard,
    handleDuplicateSelected,
    handleDeleteLayers,
  ]);

  // Every time user selects a cape, assign the uniform light beige base cloth & reset history
  const handleSelectCape = (cape: CapeDefinition) => {
    setSelectedCape(cape);
    setEditor(makeBaseState(DEFAULT_BASE_COLOR));
    selectionAnchorIdRef.current = null;
    setSelectedIds([]);
    setEditorMode('design');
    historyRef.current = [];
    futureRef.current = [];
    syncHistoryMeta();
  };

  // Single active cutout state handlers (locked alongside Cape Base!)
  const handleSelectCutoutPreset = useCallback(
    (preset: CutoutPresetId) => {
      if (!selectedCape) return;
      setEditor((prev) => {
        if (prev.base.locked) return prev;
        historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
        futureRef.current = [];
        syncHistoryMeta();
        const nextCutout: CutoutState = {
          preset,
          customMaskSrc: null,
          strokes: [],
          modified: false,
        };
        nextCutout.modified = shouldExportIdMasks(nextCutout, selectedCape.isVanillaFullBell);
        return { ...prev, cutout: nextCutout };
      });
    },
    [selectedCape]
  );

  const handleBeginCutoutStroke = useCallback(() => {
    setEditor((prev) => {
      if (prev.base.locked) return prev;
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return prev;
    });
  }, []);

  const handleUpdateCutoutStrokesLive = useCallback((strokes: CutoutStroke[]) => {
    setEditor((prev) => {
      if (prev.base.locked) return prev;
      return {
        ...prev,
        cutout: { ...prev.cutout, strokes, modified: true },
      };
    });
  }, []);

  const handleUploadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const gz = CAPE_GUIDES.safeZone;
        const maxW = gz.uMax - gz.uMin;
        const maxH = (gz.vMax - gz.vMin) * 0.85;
        let w = maxW;
        let h = w / aspect;
        if (h > maxH) {
          h = maxH;
          w = h * aspect;
        }
        const dominant = sampleImageDominantHex(img);
        const layer: Layer = {
          id: makeId(),
          type: 'image',
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 22),
          visible: true,
          locked: false,
          x: 0.5,
          y: 0.52,
          width: w,
          height: h,
          rotation: 0,
          flipX: false,
          flipY: false,
          src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          defaultColor: dominant,
          material: {
            mode: 'fullcolor',
            color: dominant,
            tintEnabled: false,
            glossiness: 0.16,
            metallic: 0.0,
            clearcoat: 0.0,
            smoothness: 0.3,
            opacity: 1.0,
          },
        };
        commitState({ ...editor, layers: [...editor.layers, layer] });
        setSelectedIds([layer.id]);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleAddVanillaDecal = (decal: VanillaDecal) => {
    const baseSize = 0.28;
    const w = decal.aspect >= 1 ? baseSize : baseSize * decal.aspect;
    const h = decal.aspect >= 1 ? baseSize / decal.aspect : baseSize;
    const cached = getCachedImageSync(decal.src);
    const dominant = cached ? sampleImageDominantHex(cached) : '#f2c25c';
    const layerId = makeId();
    const layer: Layer = {
      id: layerId,
      type: 'image',
      name: `${decal.sheetCn} #${decal.id.split('-')[1]}`,
      visible: true,
      locked: false,
      x: 0.5,
      y: 0.44,
      width: Math.max(0.06, w),
      height: Math.max(0.06, h),
      rotation: 0,
      flipX: false,
      flipY: false,
      src: decal.src,
      naturalWidth: Math.round(w * 1000),
      naturalHeight: Math.round(h * 1000),
      defaultColor: dominant,
      material: {
        mode: 'fullcolor',
        color: dominant,
        tintEnabled: false,
        glossiness: 0.22,
        metallic: 0.0,
        clearcoat: 0.08,
        smoothness: 0.5,
        opacity: 1.0,
      },
    };
    commitState({ ...editor, layers: [...editor.layers, layer] });
    setSelectedIds([layerId]);
    if (!cached) {
      loadCachedImage(decal.src)
        .then((img) => {
          const dom = sampleImageDominantHex(img);
          setEditor((prev) => ({
            ...prev,
            layers: prev.layers.map((l) =>
              l.id === layerId && l.type === 'image'
                ? {
                    ...l,
                    defaultColor: dom,
                    material: l.material.tintEnabled
                      ? l.material
                      : { ...l.material, color: dom },
                  }
                : l
            ),
          }));
        })
        .catch(() => {});
    }
  };

  const handleAddText = () => {
    const layer: Layer = {
      id: makeId(),
      type: 'text',
      name: 'SUPER EARTH',
      visible: true,
      locked: false,
      x: 0.5,
      y: 0.78,
      width: 0.42,
      height: 0.075,
      rotation: 0,
      flipX: false,
      flipY: false,
      text: 'SUPER EARTH',
      fontFamily: DEFAULT_TEXT_FONT,
      fontWeight: 700,
      strokeColor: '#0f172a',
      strokeWidth: 0,
      letterSpacing: 3,
      material: {
        mode: 'fullcolor',
        color: '#1e293b',
        glossiness: 0.16,
        metallic: 0.0,
        clearcoat: 0.0,
        smoothness: 0.35,
        opacity: 1.0,
      },
    };
    commitState({ ...editor, layers: [...editor.layers, layer] });
    setSelectedIds([layer.id]);
  };

  const handleAddDecal = (preset: DecalPreset) => {
    const layer: Layer = {
      id: makeId(),
      type: 'decal',
      decalId: preset.id,
      name: locale === 'zh' ? preset.nameZh : preset.nameEn,
      visible: true,
      locked: false,
      x: 0.5,
      y: 0.34,
      width: preset.defaultW,
      height: preset.defaultH,
      rotation: 0,
      flipX: false,
      flipY: false,
      material: {
        mode: 'fullcolor',
        color: '#1e293b',
        glossiness: 0.16,
        metallic: 0.0,
        clearcoat: 0.0,
        smoothness: 0.35,
        opacity: 1.0,
      },
    };
    commitState({ ...editor, layers: [...editor.layers, layer] });
    setSelectedIds([layer.id]);
  };

  // Strict lock guard: locked layers block content/transform edits (only `locked`, `visible`, and reordering remain allowed!)
  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<Layer>, commit = false) => {
      const updater = (prev: EditorState): EditorState => {
        const target = prev.layers.find((l) => l.id === id);
        if (!target) return prev;
        if (target.locked && patch.locked === undefined && patch.visible === undefined) {
          return prev;
        }
        return {
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)),
        };
      };
      if (commit) {
        setEditor((prev) => {
          const next = updater(prev);
          if (next === prev) return prev;
          historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
          futureRef.current = [];
          syncHistoryMeta();
          return next;
        });
      } else {
        setEditor(updater);
      }
    },
    []
  );

  // Batch position update for multi-layer group drag (skips locked layers)
  const handleMoveSelectedLayers = useCallback(
    (positions: Record<string, { x: number; y: number }>, commit: boolean) => {
      const updater = (prev: EditorState): EditorState => ({
        ...prev,
        layers: prev.layers.map((l) => {
          const p = positions[l.id];
          if (!p || l.locked) return l;
          return { ...l, x: p.x, y: p.y };
        }),
      });
      if (commit) {
        setEditor((prev) => {
          historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
          futureRef.current = [];
          syncHistoryMeta();
          return updater(prev);
        });
      } else {
        setEditor(updater);
      }
    },
    []
  );

  const handleUpdateLayerMaterial = useCallback(
    (id: string, patch: Partial<MaterialSettings>) => {
      setEditor((prev) => {
        const target = prev.layers.find((l) => l.id === id);
        if (!target || target.locked) return prev;
        return {
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === id ? { ...l, material: { ...l.material, ...patch } } : l
          ),
        };
      });
    },
    []
  );

  const handleUpdateBase = useCallback((patch: Partial<BaseLayer>) => {
    setEditor((prev) => {
      if (prev.base.locked && patch.locked === undefined) return prev;
      return { ...prev, base: { ...prev.base, ...patch } };
    });
  }, []);

  const handleUpdateBaseMaterial = useCallback((patch: Partial<MaterialSettings>) => {
    setEditor((prev) => {
      if (prev.base.locked) return prev;
      return {
        ...prev,
        base: { ...prev.base, material: { ...prev.base.material, ...patch } },
      };
    });
  }, []);

  const handleToggleBaseLock = useCallback(() => {
    setEditor((prev) => {
      historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
      futureRef.current = [];
      syncHistoryMeta();
      return { ...prev, base: { ...prev.base, locked: !prev.base.locked } };
    });
  }, []);

  const handleFitSafeZone = (id: string) => {
    const l = editor.layers.find((x) => x.id === id);
    if (!l || l.locked) return;
    const gz = CAPE_GUIDES.safeZone;
    const maxW = gz.uMax - gz.uMin;
    const maxH = gz.vMax - gz.vMin;
    const aspect = l.width / Math.max(0.001, l.height);
    let nw = maxW;
    let nh = nw / aspect;
    if (nh > maxH) {
      nh = maxH;
      nw = nh * aspect;
    }
    handleUpdateLayer(
      id,
      {
        x: (gz.uMin + gz.uMax) / 2,
        y: (gz.vMin + gz.vMax) / 2,
        width: nw,
        height: nh,
      },
      true
    );
  };

  const handleToggleVisible = (id: string) => {
    const l = editor.layers.find((x) => x.id === id);
    if (l) handleUpdateLayer(id, { visible: !l.visible }, true);
  };

  const handleToggleLock = (id: string) => {
    const l = editor.layers.find((x) => x.id === id);
    if (l) handleUpdateLayer(id, { locked: !l.locked }, true);
  };

  const handleRenameLayer = (id: string, nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    const target = editor.layers.find((x) => x.id === id);
    if (!target || target.locked || target.name === trimmed) return;
    handleUpdateLayer(id, { name: trimmed }, true);
  };

  // Locked layers CAN still be reordered (up/down or 6-dot drag)
  const handleMoveOrder = (id: string, dir: 'up' | 'down') => {
    const idx = editor.layers.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const target = dir === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= editor.layers.length) return;
    const arr = [...editor.layers];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    commitState({ ...editor, layers: arr });
  };

  const handleReorderLayer = useCallback(
    (sourceId: string, targetId: string, position: 'above' | 'below') => {
      if (sourceId === targetId) return;
      setEditor((prev) => {
        const srcIdx = prev.layers.findIndex((l) => l.id === sourceId);
        if (srcIdx < 0) return prev;
        const moving = prev.layers[srcIdx];
        const remaining = prev.layers.filter((l) => l.id !== sourceId);
        const tgtIdx = remaining.findIndex((l) => l.id === targetId);
        if (tgtIdx < 0) return prev;
        const insertAt = position === 'above' ? tgtIdx + 1 : tgtIdx;
        remaining.splice(insertAt, 0, moving);
        historyRef.current = [...historyRef.current.slice(-39), structuredClone(prev)];
        futureRef.current = [];
        syncHistoryMeta();
        return { ...prev, layers: remaining };
      });
    },
    []
  );

  const hasUnsavedWork =
    Boolean(selectedCape) &&
    (editor.layers.length > 0 ||
      editor.cutout.strokes.length > 0 ||
      editor.cutout.preset !== 'full' ||
      editor.base.color !== DEFAULT_BASE_COLOR);

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedWork]);

  const handleOpenCatalog = () => {
    if (hasUnsavedWork && !window.confirm(t.confirmLeaveCape)) {
      return;
    }
    setSelectedCape(null);
  };

  const runExportForTarget = async (target: CapeDefinition) => {
    if (!target.capeLutId || !target.materialLutId) return;
    setExportState({ active: true, percent: 3, stage: 'render' });

    try {
      // Sync-export MaterialLut & IdMasksArray for all sibling capes sharing target.capeLutId
      const linkedCapes = [
        target,
        ...CAPES.filter((c) => c.id !== target.id && c.capeLutId === target.capeLutId),
      ];
      const seenMatIds = new Set<string>();
      const materialLuts: Array<{ id: string; rows: number }> = [];
      for (const c of linkedCapes) {
        if (c.materialLutId && !seenMatIds.has(c.materialLutId)) {
          seenMatIds.add(c.materialLutId);
          materialLuts.push({ id: c.materialLutId, rows: c.materialLutRows || 5 });
        }
      }
      const idMasksIds = Array.from(
        new Set(linkedCapes.map((c) => c.idMasksId).filter((id): id is string => Boolean(id)))
      );

      const hasIdMasksSlot = idMasksIds.length > 0;
      const { rgba, pbrRows } = await renderExportDecalSheet(
        editor.base,
        editor.layers,
        resolution,
        hasIdMasksSlot
      );

      let idMasksId: string | null = null;
      let idMasksRgba: Uint8Array | null = null;
      const idMasksSize = 1024;
      const hasCustomCutout = shouldExportIdMasks(editor.cutout, target.isVanillaFullBell);
      if (hasIdMasksSlot) {
        idMasksId = target.idMasksId ?? idMasksIds[0];
        idMasksRgba = await renderExportIdMasksRgba(
          editor.cutout,
          selectedCape?.hemType ?? target.hemType,
          idMasksSize,
          selectedCape?.vanillaMask,
          editor.base,
          editor.layers
        );
      }

      const worker = new Worker(new URL('./engine/exportWorker.ts', import.meta.url), {
        type: 'module',
      });

      worker.onmessage = async (
        ev: MessageEvent<ExportWorkerProgress | ExportWorkerDone | ExportWorkerError>
      ) => {
        const msg = ev.data;
        if (msg.type === 'progress') {
          setExportState((s) => ({ ...s, percent: msg.percent, stage: msg.stage }));
        } else if (msg.type === 'error') {
          worker.terminate();
          setExportState({ active: false, percent: 0, stage: '', error: msg.message });
        } else if (msg.type === 'done') {
          worker.terminate();
          // Smart auto-naming: <capeName>[_<cutoutPreset>]_<2K|4K>_<YYYYMMDD>.zip
          const presetInfo = CUTOUT_PRESETS.find((p) => p.id === editor.cutout.preset);
          const cutoutTag = hasCustomCutout
            ? `_${locale === 'zh' ? presetInfo?.nameZh ?? editor.cutout.preset : editor.cutout.preset}`
            : '';
          const resTag = resolution === 4096 ? '4K' : '2K';
          const dateTag = formatDateTag();
          const capeLabel = locale === 'zh' ? target.nameCn : target.id;
          const baseName = `${sanitizeFileName(capeLabel + cutoutTag)}_${resTag}_${dateTag}.zip`;
          try {
            const savedName = await saveZipBytes(msg.zipBytes, baseName);
            setExportState({
              active: false,
              percent: 100,
              stage: 'done',
              doneFile: savedName,
            });
          } catch {
            setExportState({ active: false, percent: 0, stage: '' });
          }
        }
      };

      const transferables: Transferable[] = [rgba.buffer];
      if (idMasksRgba) transferables.push(idMasksRgba.buffer);

      worker.postMessage(
        {
          rgba,
          atlasSize: resolution,
          decalSheetId: target.decalSheetId,
          capeLutId: target.capeLutId,
          materialLutId: target.materialLutId,
          materialLutRows: target.materialLutRows || 5,
          materialLuts,
          pbrRows,
          idMasksId,
          idMasksIds,
          idMasksRgba,
          idMasksSize: idMasksRgba ? idMasksSize : undefined,
        },
        transferables
      );
    } catch (err) {
      setExportState({
        active: false,
        percent: 0,
        stage: '',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleExportClick = () => {
    if (!selectedCape || exportState.active) return;
    if (
      shouldExportIdMasks(editor.cutout, selectedCape.isVanillaFullBell) &&
      (!selectedCape.exportable || !selectedCape.idMasksId)
    ) {
      if (!cutoutExportableCapes.some((c) => c.id === fallbackSlotId)) {
        setFallbackSlotId(
          cutoutExportableCapes.find((c) => c.id === 'stars-and-suffrage')?.id ??
            cutoutExportableCapes[0]?.id ??
            ''
        );
      }
      setSlotModalMode('cutout');
      return;
    }
    if (selectedCape.exportable) {
      runExportForTarget(selectedCape);
    } else {
      setSlotModalMode('general');
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-white text-slate-900">
      <TopBar
        t={t}
        locale={locale}
        onLocaleChange={handleLocaleChange}
        selectedCape={selectedCape}
        onOpenCatalog={handleOpenCatalog}
        canUndo={historyMeta.canUndo}
        canRedo={historyMeta.canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        showGuides={showGuides}
        onToggleGuides={() => setShowGuides((v) => !v)}
        onSaveProject={handleSaveProject}
        onLoadProjectFile={handleLoadProjectFile}
        resolution={resolution}
        onResolutionChange={handleResolutionChange}
        isExporting={exportState.active}
        onExport={handleExportClick}
      />

      {!selectedCape ? (
        <CapeCatalog t={t} locale={locale} onSelect={handleSelectCape} />
      ) : (
        <div className="flex-1 min-h-0 flex">
          <LeftSidebar
            t={t}
            locale={locale}
            hemType={selectedCape.hemType}
            vanillaMask={selectedCape.vanillaMask}
            editorMode={editorMode}
            onEditorModeChange={setEditorMode}
            cutout={editor.cutout}
            brush={brush}
            onSelectCutoutPreset={handleSelectCutoutPreset}
            onBrushChange={(patch) => setBrush((b) => ({ ...b, ...patch }))}
            base={editor.base}
            layers={editor.layers}
            selectedIds={selectedIds}
            onSelectLayer={handleSelectLayer}
            onSelectBase={handleSelectBase}
            onToggleBaseLock={handleToggleBaseLock}
            onUploadFile={handleUploadFile}
            onAddText={handleAddText}
            onAddDecal={handleAddDecal}
            onAddVanillaDecal={handleAddVanillaDecal}
            onToggleVisible={handleToggleVisible}
            onToggleLock={handleToggleLock}
            onRenameLayer={handleRenameLayer}
            onDuplicate={(id) => handleDuplicateSelected([id])}
            onMirrorDuplicate={handleMirrorDuplicate}
            onDelete={handleDeleteLayer}
            onMoveOrder={handleMoveOrder}
            onReorderLayer={handleReorderLayer}
          />
          <CapeCanvas
            t={t}
            cape={selectedCape}
            base={editor.base}
            layers={editor.layers}
            selectedIds={selectedIds}
            showGuides={showGuides}
            editorMode={editorMode}
            cutout={editor.cutout}
            brush={brush}
            onSelectIds={(ids) => {
              if (ids.length === 0) selectionAnchorIdRef.current = null;
              else if (ids.length === 1) selectionAnchorIdRef.current = ids[0];
              setSelectedIds(ids);
            }}
            onSelectLayer={handleSelectLayer}
            onUpdateLayer={handleUpdateLayer}
            onMoveSelectedLayers={handleMoveSelectedLayers}
            onBeginCutoutStroke={handleBeginCutoutStroke}
            onUpdateCutoutStrokesLive={handleUpdateCutoutStrokesLive}
            onDropFile={handleUploadFile}
          />
          <RightInspector
            t={t}
            locale={locale}
            cape={selectedCape}
            cutout={editor.cutout}
            base={editor.base}
            layers={editor.layers}
            selectedIds={selectedIds}
            onUpdateBase={handleUpdateBase}
            onUpdateBaseMaterial={handleUpdateBaseMaterial}
            onToggleBaseLock={handleToggleBaseLock}
            onUpdateLayer={handleUpdateLayer}
            onUpdateLayerMaterial={handleUpdateLayerMaterial}
            onToggleLayerLock={handleToggleLock}
            onMirrorDuplicate={handleMirrorDuplicate}
            onFitSafeZone={handleFitSafeZone}
          />
        </div>
      )}

      {/* Fallback Export Slot Selector Modal for newer capes or capes without IdMasksArray */}
      {slotModalMode !== 'none' && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-1.5">
              {slotModalMode === 'cutout' ? t.cutoutSlotPickerTitle : t.slotPickerTitle}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              {slotModalMode === 'cutout' ? t.cutoutSlotPickerDesc : t.slotPickerDesc}
            </p>
            <select
              value={fallbackSlotId}
              onChange={(e) => setFallbackSlotId(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm mb-5 outline-none focus:border-slate-400"
            >
              {(slotModalMode === 'cutout' ? cutoutExportableCapes : exportableCapes).map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === 'zh' ? `${c.nameCn} (${c.nameEn})` : c.nameEn}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSlotModalMode('none')}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  const list = slotModalMode === 'cutout' ? cutoutExportableCapes : exportableCapes;
                  const target = list.find((c) => c.id === fallbackSlotId);
                  setSlotModalMode('none');
                  if (target) runExportForTarget(target);
                }}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                {t.slotPickerConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Progress / Done / Error Modal */}
      {(exportState.active || exportState.doneFile || exportState.error) && (
        <div className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            {exportState.active ? (
              <div>
                <h3 className="text-base font-semibold text-slate-900 mb-1">
                  {t.exporting}
                </h3>
                <p className="text-xs text-slate-500 mb-4 font-mono">
                  {exportState.stage.toUpperCase()} · {exportState.percent}%
                </p>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-slate-900 transition-all duration-150"
                    style={{ width: `${exportState.percent}%` }}
                  />
                </div>
              </div>
            ) : exportState.error ? (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-base font-semibold text-red-600">Error</h3>
                  <button
                    onClick={() => setExportState({ active: false, percent: 0, stage: '' })}
                    className="p-1 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 font-mono break-all bg-red-50 p-3 rounded-lg border border-red-100">
                  {exportState.error}
                </p>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 text-emerald-600 mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="text-base font-semibold text-slate-900">
                    {t.exportDoneTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  {t.exportDoneDesc}
                </p>
                <div className="space-y-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3 mb-4 font-mono">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">{t.exportFileLabel}:</span>
                    <span className="text-slate-800 truncate">{exportState.doneFile}</span>
                  </div>
                </div>
                <button
                  onClick={() => setExportState({ active: false, percent: 0, stage: '' })}
                  className="w-full h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition"
                >
                  {t.close}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
