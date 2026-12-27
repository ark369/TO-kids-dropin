import { useEffect, useRef } from 'react';
import { formatDateChip } from '../lib/filters';

interface DateStripProps {
  dates: string[];
  selectedDate: string;
  todayIso: string;
  countsByDate: Map<string, number>;
  onSelect: (date: string) => void;
}

export function DateStrip({
  dates,
  selectedDate,
  todayIso,
  countsByDate,
  onSelect,
}: DateStripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const active = activeRef.current;
    if (!container || !active) return;
    const targetLeft = active.offsetLeft - container.clientWidth / 2 + active.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [selectedDate]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label="Select schedule date"
      className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pt-0.5"
    >
      {dates.map((iso) => {
        const isSelected = iso === selectedDate;
        const count = countsByDate.get(iso) ?? 0;
        const { top, bottom } = formatDateChip(iso, todayIso);

        return (
          <button
            key={iso}
            ref={isSelected ? activeRef : undefined}
            role="tab"
            aria-selected={isSelected}
            type="button"
            onClick={() => onSelect(iso)}
            className={`flex min-w-[74px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2 text-center transition-all ${
              isSelected
                ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                : count > 0
                  ? 'border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50/50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-700'
                  : 'border-slate-200/70 bg-slate-100/70 text-slate-400 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-wide ${
                isSelected ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {top}
            </span>
            <span className="mt-0.5 text-xs font-bold whitespace-nowrap">{bottom}</span>
            <span
              className={`mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                isSelected
                  ? 'bg-teal-700/80 text-white'
                  : count > 0
                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
