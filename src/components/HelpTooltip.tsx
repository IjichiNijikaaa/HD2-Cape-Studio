import { useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface HelpTooltipProps {
  text: string;
}

/**
 * Fixed-position hover tooltip so explanations are NEVER clipped
 * inside scrollable inspector panels.
 */
export function HelpTooltip({ text }: HelpTooltipProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const show = () => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipW = 240;
    const left = Math.max(
      12,
      Math.min(window.innerWidth - tooltipW - 12, rect.left + rect.width / 2 - tooltipW + 24)
    );
    const showAbove = rect.top > 120;
    const top = showAbove ? rect.top - 8 : rect.bottom + 8;
    setPos({ top, left });
  };

  const hide = () => setPos(null);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        aria-label={text}
        className="inline-flex items-center justify-center text-slate-400 hover:text-slate-700 transition cursor-help shrink-0"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {pos && (
        <div
          className="fixed z-[120] w-[240px] px-3 py-2 rounded-lg bg-slate-900 text-white text-[11px] leading-relaxed shadow-xl pointer-events-none"
          style={{
            left: `${pos.left}px`,
            top: `${pos.top}px`,
            transform: pos.top > 120 ? 'translateY(-100%)' : 'none',
          }}
        >
          {text}
        </div>
      )}
    </>
  );
}
