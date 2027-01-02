import { useMemo, useState } from 'react';
import { ExternalLink, Info, Search, X } from 'lucide-react';
import { CAPES, type CapeDefinition } from '../data/capes';
import { BilibiliIcon, GitHubIcon, HeyboxIcon } from './BrandLogo';
import {
  SHEET_GROUPS,
  getSheetGroup,
  type SheetGroupId,
} from '../data/sheetGroups';
import type { Locale } from '../types/editor';
import type { Translations } from '../i18n/translations';

interface CapeCatalogProps {
  t: Translations;
  locale: Locale;
  onSelect: (cape: CapeDefinition) => void;
}

type FilterKey = 'all' | 'long' | 'short';

function isCapeEditable(cape: CapeDefinition): boolean {
  return cape.exportable && Boolean(cape.idMasksId);
}

export function CapeCatalog({ t, locale, onSelect }: CapeCatalogProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [groupFilter, setGroupFilter] = useState<'all' | SheetGroupId>('all');
  const [guideOpen, setGuideOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAPES.filter((c) => {
      if (filter === 'long' && c.hemType !== 'long') return false;
      if (filter === 'short' && c.hemType !== 'short') return false;
      if (groupFilter !== 'all') {
        if (!isCapeEditable(c)) return false;
        if (getSheetGroup(c.decalSheetId)?.id !== groupFilter) return false;
      }
      if (!q) return true;
      return c.nameCn.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q);
    }).sort((a, b) => {
      const ae = isCapeEditable(a) ? 0 : 1;
      const be = isCapeEditable(b) ? 0 : 1;
      if (ae !== be) return ae - be;
      return a.idx - b.idx;
    });
  }, [query, filter, groupFilter]);

  const editableCount = useMemo(
    () => filtered.filter(isCapeEditable).length,
    [filtered]
  );

  const filterTabs: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: t.filterAll },
    { key: 'long', label: t.filterLong },
    { key: 'short', label: t.filterShort },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-white">
      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {t.catalogTitle}
            </h1>
            <p className="text-sm text-slate-500 mt-1">{t.catalogSubtitle}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 text-sm outline-none transition"
            />
          </div>
        </div>

        {/* Compact 2-Row Author Strip */}
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2">
          <span className="text-xs font-medium text-slate-500 pt-0.5 shrink-0">
            {t.authorCreditLabel}
          </span>

          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <img
                src="./author-avatar.webp"
                alt="Ijichi_Nijikaaa"
                className="w-6 h-6 rounded-full border border-slate-200 bg-white object-cover shrink-0"
              />
              <a
                href="https://space.bilibili.com/513296134"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-200 bg-white hover:border-slate-400 text-xs font-medium text-slate-700 hover:text-slate-950 transition"
              >
                <BilibiliIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>{t.authorBilibili} · Ijichi_Nijikaaa</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              <a
                href="https://xiaoheihe.cn/app/user/profile/69040356"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-200 bg-white hover:border-slate-400 text-xs font-medium text-slate-700 hover:text-slate-950 transition"
              >
                <HeyboxIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>{t.authorHeybox} · 伊地知虹夏a</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              <a
                href="https://github.com/IjichiNijikaaa/HD2-Cape-Studio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-slate-200 bg-white hover:border-slate-400 text-xs font-medium text-slate-700 hover:text-slate-950 transition"
              >
                <GitHubIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>{t.authorGitHub} · HD2-Cape-Studio</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>

            <div className="flex items-center gap-1.5">
              <img
                src="./antigravity-icon.webp"
                alt="Antigravity"
                className="w-6 h-6 rounded-md object-contain shrink-0"
              />
              <span className="text-xs font-medium text-slate-700">
                {t.authorAntigravity}
              </span>
            </div>
          </div>
        </div>

        {/* Length + 5-Group Sheet Filters + Coexistence Guide Button */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                filter === tab.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <span className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:inline-block" />

          <button
            onClick={() => setGroupFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              groupFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {t.groupAll}
          </button>
          {SHEET_GROUPS.map((g) => {
            const active = groupFilter === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setGroupFilter(active ? 'all' : g.id)}
                className={`px-2.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t.groupShort.replace('{n}', String(g.id))}
              </button>
            );
          })}

          <button
            onClick={() => setGuideOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.coexistGuideBtn}</span>
          </button>

          <span className="ml-auto text-xs text-slate-400">
            {t.catalogCountLabel
              .replace('{n}', String(editableCount))
              .replace('{total}', String(filtered.length))}
          </span>
        </div>

        {/* Minimalist Cape Grid: Editable Capes (with subtle Group badge) vs Disabled Gray Capes */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map((cape) => {
            const editable = isCapeEditable(cape);
            const group = editable ? getSheetGroup(cape.decalSheetId) : undefined;
            const noMaskOnly = cape.exportable && !cape.idMasksId;
            const isSpecialMaterial = !cape.exportable && Boolean(cape.archiveHash);
            const disabledReason = noMaskOnly
              ? t.capeNoMaskReason
              : isSpecialMaterial
                ? t.capeSpecialMaterialReason
                : t.capeUnmappedReason;
            const disabledTag = noMaskOnly
              ? t.capeNoMaskTag
              : isSpecialMaterial
                ? t.capeSpecialMaterialTag
                : t.capeUnmappedTag;

            if (!editable) {
              return (
                <button
                  key={cape.id}
                  type="button"
                  disabled
                  title={disabledReason}
                  className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-3 flex flex-col items-center text-center opacity-70 cursor-not-allowed select-none"
                >
                  <div className="w-full aspect-square rounded-lg bg-slate-100/90 flex items-center justify-center p-2 mb-2.5">
                    {cape.thumb ? (
                      <img
                        src={cape.thumb}
                        alt={locale === 'zh' ? cape.nameCn : cape.nameEn}
                        loading="lazy"
                        className="w-full h-full object-contain grayscale opacity-55"
                      />
                    ) : (
                      <div className="w-12 h-16 rounded bg-slate-200" />
                    )}
                  </div>
                  <span className="text-[13px] font-medium text-slate-400 leading-snug line-clamp-2">
                    {locale === 'zh' ? cape.nameCn : cape.nameEn}
                  </span>
                  <span className="mt-1 text-[10.5px] leading-snug text-slate-400">
                    {disabledTag}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={cape.id}
                onClick={() => onSelect(cape)}
                className="group bg-white border border-slate-200 hover:border-slate-900 rounded-xl p-3 flex flex-col items-center text-center transition-all duration-150 hover:shadow-md hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="relative w-full aspect-square rounded-lg bg-slate-50 group-hover:bg-slate-100/80 flex items-center justify-center p-2 mb-2.5 transition">
                  {group && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-px rounded text-[10px] font-medium border leading-tight bg-white/95 text-slate-600 border-slate-200">
                      {t.groupShort.replace('{n}', String(group.id))}
                    </span>
                  )}
                  {cape.thumb ? (
                    <img
                      src={cape.thumb}
                      alt={locale === 'zh' ? cape.nameCn : cape.nameEn}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-150"
                    />
                  ) : (
                    <div className="w-12 h-16 rounded bg-slate-200" />
                  )}
                </div>
                <span className="text-[13px] font-medium text-slate-800 group-hover:text-slate-950 leading-snug line-clamp-2">
                  {locale === 'zh' ? cape.nameCn : cape.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Cape Coexistence Guide Modal */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-slate-700 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-900">
                  {t.coexistTitle}
                </h2>
              </div>
              <button
                onClick={() => setGuideOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-600 leading-relaxed max-h-[75vh] overflow-y-auto">
              <p>{t.coexistIntro}</p>

              {/* Exact 5-Group Summary Pills */}
              <div className="flex flex-wrap gap-2">
                {SHEET_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setGroupFilter(g.id);
                      setGuideOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 transition"
                  >
                    <span className="font-semibold">
                      {t.groupShort.replace('{n}', String(g.id))}
                    </span>
                    <span className="opacity-80">
                      {t.coexistCountUnit.replace('{n}', String(g.count))}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                  <div className="font-semibold text-slate-900 mb-0.5">
                    {t.coexistRuleCrossTitle}
                  </div>
                  <p className="text-slate-600">{t.coexistRuleCrossDesc}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                  <div className="font-semibold text-slate-900 mb-0.5">
                    {t.coexistRuleSameTitle}
                  </div>
                  <p className="text-slate-600">{t.coexistRuleSameDesc}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
                  <div className="font-semibold text-slate-900">
                    {t.coexistRuleSpecialTitle}
                  </div>
                  <p className="text-slate-600">{t.coexistRuleTwin}</p>
                  <p className="text-slate-600">{t.coexistRuleMat}</p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 flex justify-end bg-slate-50/50">
              <button
                onClick={() => setGuideOpen(false)}
                className="h-8 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition"
              >
                {t.coexistClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
