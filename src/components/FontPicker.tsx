import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import {
  DESIGN_FONTS,
  findFontByValue,
  type FontCategory,
} from '../data/fonts';
import type { Locale } from '../types/editor';
import type { Translations } from '../i18n/translations';

interface FontPickerProps {
  t: Translations;
  locale: Locale;
  value: string;
  disabled?: boolean;
  onChange: (fontFamily: string) => void;
}

export function FontPicker({
  t,
  locale,
  value,
  disabled = false,
  onChange,
}: FontPickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FontCategory>('all');
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const activeFont = useMemo(() => findFontByValue(value), [value]);

  const categories: Array<{ id: FontCategory; label: string }> = useMemo(
    () => [
      { id: 'all', label: t.fontCatAll },
      { id: 'zh', label: t.fontCatZh },
      { id: 'tactical', label: t.fontCatTactical },
      { id: 'classic', label: t.fontCatClassic },
      { id: 'creative', label: t.fontCatCreative },
    ],
    [t]
  );

  const visibleFonts = useMemo(
    () =>
      category === 'all'
        ? DESIGN_FONTS
        : DESIGN_FONTS.filter((f) => f.category === category),
    [category]
  );

  const computePos = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const popW = 296;
    const popH = 380;
    const margin = 8;
    let left = rect.right - popW;
    if (left < margin) left = margin;
    if (left + popW > window.innerWidth - margin) {
      left = window.innerWidth - popW - margin;
    }
    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - popH - 6);
    }
    setPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    computePos();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => computePos();
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  const legacyLabel = useMemo(() => {
    const first = value.split(',')[0]?.replace(/['"]/g, '').trim();
    return first || value;
  }, [value]);

  const displayLabel = activeFont
    ? locale === 'zh'
      ? activeFont.nameZh
      : activeFont.nameEn
    : legacyLabel;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
        }}
        className="w-full h-8 rounded-md border border-slate-200 bg-white hover:border-slate-400 px-2.5 flex items-center justify-between gap-2 text-xs text-slate-800 outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        <span className="truncate" style={{ fontFamily: value }}>
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={popRef}
            className="fixed z-[150] w-[296px] max-h-[380px] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden"
            style={{ top: pos.top, left: pos.left }}
          >
            {/* Category filter strip */}
            <div className="p-2 border-b border-slate-100 bg-slate-50/70 shrink-0 flex items-center gap-1 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-medium whitespace-nowrap transition cursor-pointer ${
                    category === cat.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Scrollable font specimen list */}
            <div className="flex-1 overflow-y-auto p-1.5 space-y-1 min-h-0">
              {visibleFonts.map((font) => {
                const selected = activeFont?.id === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => {
                      onChange(font.value);
                      setOpen(false);
                    }}
                    className={`w-full text-left rounded-lg px-2.5 py-2 border transition cursor-pointer flex items-center gap-2 ${
                      selected
                        ? 'border-slate-900 bg-slate-900/5'
                        : 'border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[15px] leading-snug text-slate-900 truncate"
                        style={{ fontFamily: font.value }}
                      >
                        {font.sample}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10.5px] text-slate-500 truncate">
                          {locale === 'zh' ? font.nameZh : font.nameEn}
                        </span>
                        <span className="text-[9.5px] px-1.5 py-px rounded bg-slate-100 text-slate-500 font-medium shrink-0">
                          {locale === 'zh' ? font.tagZh : font.tagEn}
                        </span>
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-slate-900" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
