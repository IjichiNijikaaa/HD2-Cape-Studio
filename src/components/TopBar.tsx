import { useRef } from 'react';
import {
  ChevronLeft,
  Download,
  FolderOpen,
  Grid3x3,
  Loader2,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { CapeDefinition } from '../data/capes';
import { getSheetGroup } from '../data/sheetGroups';
import type { ExportResolution, Locale } from '../types/editor';
import type { Translations } from '../i18n/translations';

interface TopBarProps {
  t: Translations;
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  selectedCape: CapeDefinition | null;
  onOpenCatalog: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  onSaveProject: () => void;
  onLoadProjectFile: (file: File) => void;
  resolution: ExportResolution;
  onResolutionChange: (r: ExportResolution) => void;
  isExporting: boolean;
  onExport: () => void;
}

export function TopBar({
  t,
  locale,
  onLocaleChange,
  selectedCape,
  onOpenCatalog,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showGuides,
  onToggleGuides,
  onSaveProject,
  onLoadProjectFile,
  resolution,
  onResolutionChange,
  isExporting,
  onExport,
}: TopBarProps) {
  const projectInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="h-[54px] shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 select-none z-30">
      <input
        ref={projectInputRef}
        type="file"
        accept=".json,.hd2cape.json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onLoadProjectFile(f);
          e.target.value = '';
        }}
      />
      {/* Left: Brand + Active Cape Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenCatalog}
          className="flex items-center gap-2.5 shrink-0 hover:opacity-85 transition cursor-pointer"
          title={t.backToCatalog}
        >
          <BrandLogo className="w-8 h-8" />
          <span className="font-semibold text-[15px] tracking-tight text-slate-900 hidden sm:inline">
            {t.appName}
          </span>
        </button>

        {selectedCape && (
          <>
            <span className="h-5 w-px bg-slate-200 shrink-0" />
            <button
              onClick={onOpenCatalog}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition cursor-pointer min-w-0"
              title={t.changeCape}
            >
              <ChevronLeft className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              {selectedCape.thumb && (
                <img
                  src={selectedCape.thumb}
                  alt=""
                  className="w-5 h-5 object-contain shrink-0"
                />
              )}
              <span className="truncate max-w-[160px]">
                {locale === 'zh' ? selectedCape.nameCn : selectedCape.nameEn}
              </span>
              {(() => {
                const grp = getSheetGroup(selectedCape.decalSheetId);
                if (!grp || !selectedCape.exportable || !selectedCape.idMasksId) return null;
                return (
                  <span className="px-1.5 py-px rounded text-[10px] font-medium border leading-tight shrink-0 bg-white text-slate-600 border-slate-200">
                    {t.groupShort.replace('{n}', String(grp.id))}
                  </span>
                );
              })()}
            </button>
          </>
        )}
      </div>

      {/* Center: Quick Canvas Controls */}
      {selectedCape && (
        <div className="hidden md:flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent transition cursor-pointer"
            title={`${t.undo} (Ctrl+Z)`}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent transition cursor-pointer"
            title={`${t.redo} (Ctrl+Y)`}
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-slate-200 mx-0.5" />
          <button
            onClick={onToggleGuides}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              showGuides
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            <span>{t.guides}</span>
          </button>
          <span className="w-px h-4 bg-slate-200 mx-0.5" />
          <button
            onClick={onSaveProject}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
            title={t.saveProjectTip}
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{t.saveProject}</span>
          </button>
          <button
            onClick={() => projectInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900 transition cursor-pointer"
            title={t.loadProjectTip}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{t.loadProject}</span>
          </button>
        </div>
      )}

      {/* Right: Language Switcher + Quality + Export */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Manual 中文 / EN Switcher */}
        <div
          className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200"
          role="group"
          aria-label="Language"
        >
          <button
            onClick={() => onLocaleChange('zh')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              locale === 'zh'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            中文
          </button>
          <button
            onClick={() => onLocaleChange('en')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              locale === 'en'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            EN
          </button>
        </div>

        {!selectedCape ? (
          <button
            onClick={() => projectInputRef.current?.click()}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            title={t.loadProjectTip}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{t.loadProject}</span>
          </button>
        ) : (
          <>
            <select
              value={resolution}
              onChange={(e) => onResolutionChange(Number(e.target.value) as ExportResolution)}
              disabled={isExporting}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none hover:border-slate-300 focus:border-slate-400 cursor-pointer"
            >
              <option value={2048}>{t.quality2k}</option>
              <option value={4096}>{t.quality4k}</option>
            </select>

            <button
              onClick={onExport}
              disabled={isExporting}
              className="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExporting ? t.exporting : t.exportZip}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
