import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const QUICK_SWATCHES = [
  '#ffffff',
  '#e2e8f0',
  '#64748b',
  '#1e293b',
  '#0f172a',
  '#000000',
  '#f2c25c',
  '#f59e0b',
  '#ef4444',
  '#b91c1c',
  '#ec4899',
  '#8b5cf6',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#65a30d',
];

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function normalizeHex(raw: string): string | null {
  const s = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) {
    return `#${s}`.toLowerCase();
  }
  return null;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const norm = normalizeHex(hex) ?? '#f2c25c';
  const n = parseInt(norm.slice(1), 16);
  const r = ((n >>> 16) & 255) / 255;
  const g = ((n >>> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  return { h: h * 360, s, v: max };
}

function hsvToHex(h: number, s: number, v: number): string {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toByte = (val: number) =>
    clamp(Math.round((val + m) * 255), 0, 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

interface ColorPickerProps {
  value: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  onChange: (hex: string) => void;
}

export function ColorPicker({
  value,
  disabled = false,
  size = 'md',
  onChange,
}: ColorPickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());

  // Sync external value changes while keeping current hue stable for pure grays/black/white
  useEffect(() => {
    const next = hexToHsv(value);
    setHsv((prev) => ({
      h: next.s === 0 || next.v === 0 ? prev.h : next.h,
      s: next.s,
      v: next.v,
    }));
    setHexDraft((normalizeHex(value) ?? value).toUpperCase());
  }, [value]);

  const computePos = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const popW = 228;
    const popH = 266;
    const margin = 8;
    let left = rect.right - popW;
    if (left < margin) left = margin;
    if (left + popW > window.innerWidth - margin) left = window.innerWidth - popW - margin;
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
      const t = e.target as Node;
      if (popRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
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

  const emitHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    setHexDraft(hex.toUpperCase());
    onChange(hex);
  };

  const handleSvPointer = (clientX: number, clientY: number) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = 1 - clamp((clientY - rect.top) / rect.height, 0, 1);
    emitHsv({ h: hsv.h, s, v });
  };

  const handleHuePointer = (clientX: number) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect) return;
    const h = clamp((clientX - rect.left) / rect.width, 0, 1) * 360;
    emitHsv({ h, s: hsv.s, v: hsv.v });
  };

  const startDragSv = (e: React.PointerEvent) => {
    e.preventDefault();
    handleSvPointer(e.clientX, e.clientY);
    const onMove = (ev: PointerEvent) => handleSvPointer(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startDragHue = (e: React.PointerEvent) => {
    e.preventDefault();
    handleHuePointer(e.clientX);
    const onMove = (ev: PointerEvent) => handleHuePointer(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const swatchSizeClass = size === 'sm' ? 'w-7 h-6' : 'w-8 h-6';
  const pureHueHex = hsvToHex(hsv.h, 1, 1);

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
        className={`${swatchSizeClass} rounded border border-slate-300 shadow-inner p-0.5 bg-white shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:border-slate-500 transition flex items-center justify-center`}
      >
        <span
          className="w-full h-full rounded-[2px] border border-black/10 block"
          style={{ backgroundColor: value }}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={popRef}
            className="fixed z-[150] w-[228px] bg-white border border-slate-200 rounded-xl shadow-2xl p-3 select-none space-y-2.5"
            style={{ top: pos.top, left: pos.left }}
          >
            {/* 2D Saturation / Value Square */}
            <div
              ref={svRef}
              onPointerDown={startDragSv}
              className="relative w-full h-[132px] rounded-lg overflow-hidden cursor-crosshair border border-slate-200"
              style={{ backgroundColor: pureHueHex }}
            >
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to right, #ffffff, transparent)' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to top, #000000, transparent)' }}
              />
              <div
                className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_2px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  left: `${hsv.s * 100}%`,
                  top: `${(1 - hsv.v) * 100}%`,
                }}
              />
            </div>

            {/* Hue Rainbow Bar */}
            <div
              ref={hueRef}
              onPointerDown={startDragHue}
              className="relative w-full h-3.5 rounded-full cursor-ew-resize border border-slate-200"
              style={{
                background:
                  'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
              }}
            >
              <div
                className="absolute top-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-900 shadow-sm -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{ left: `${(hsv.h / 360) * 100}%` }}
              />
            </div>

            {/* 16 Curated Quick Swatches */}
            <div className="grid grid-cols-8 gap-1">
              {QUICK_SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => {
                    const next = hexToHsv(sw);
                    setHsv((prev) => ({
                      h: next.s === 0 || next.v === 0 ? prev.h : next.h,
                      s: next.s,
                      v: next.v,
                    }));
                    setHexDraft(sw.toUpperCase());
                    onChange(sw);
                  }}
                  className={`aspect-square rounded border cursor-pointer transition hover:scale-110 ${
                    normalizeHex(value) === sw
                      ? 'border-slate-900 ring-1 ring-slate-900'
                      : 'border-black/15'
                  }`}
                  style={{ backgroundColor: sw }}
                  title={sw.toUpperCase()}
                />
              ))}
            </div>

            {/* Editable Hex Input */}
            <div className="flex items-center gap-2 pt-0.5">
              <span
                className="w-6 h-6 rounded border border-black/15 shrink-0"
                style={{ backgroundColor: normalizeHex(hexDraft) ?? value }}
              />
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => {
                  const v = e.target.value;
                  setHexDraft(v);
                  const norm = normalizeHex(v);
                  if (norm) {
                    const next = hexToHsv(norm);
                    setHsv((prev) => ({
                      h: next.s === 0 || next.v === 0 ? prev.h : next.h,
                      s: next.s,
                      v: next.v,
                    }));
                    onChange(norm);
                  }
                }}
                className="flex-1 h-7 rounded-md border border-slate-200 bg-slate-50 focus:bg-white focus:border-slate-400 px-2 text-xs font-mono text-slate-800 uppercase outline-none"
                placeholder="#RRGGBB"
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
