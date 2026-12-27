import { useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES,
  CATEGORY_META,
  filterSessions,
  formatShortRange,
  parseCategoriesParam,
  serializeCategoriesParam,
  toggleCategorySelection,
} from '../lib/filters';
import type { Category } from '../types';
import { ScheduleExplorer } from '../components/ScheduleExplorer';

export function HomePage() {
  const {
    meta,
    programs,
    sessions,
    venueById,
    todayIso,
    sourceFilter,
    dropInOnly,
    kidAges,
    agePreset,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const scheduleRef = useRef<HTMLElement>(null);

  const defaultDate = useMemo(() => {
    if (!meta) return todayIso;
    if (todayIso >= meta.startDate && todayIso <= meta.endDate) return todayIso;
    return meta.startDate;
  }, [meta, todayIso]);

  const selectedDate = searchParams.get('date') || defaultDate;
  const selectedCategories = useMemo(
    () => parseCategoriesParam(searchParams.get('categories')),
    [searchParams]
  );

  useEffect(() => {
    document.title = 'TO Kids Drop-In — Toronto Kids & Family Drop-In Programs';
  }, []);

  // Scroll smoothly to schedule if arriving from a deep link with #schedule
  useEffect(() => {
    if (window.location.hash === '#schedule') {
      scheduleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Sessions matching global parent filters (source, drop-in, kid ages)
  const globallyFiltered = useMemo(
    () =>
      filterSessions(sessions, venueById, {
        sourceFilter,
        dropInOnly,
        kidAges,
        agePreset,
      }),
    [sessions, venueById, sourceFilter, dropInOnly, kidAges, agePreset]
  );

  const countsByCategory = useMemo(() => {
    const map = new Map<Category, number>();
    for (const s of globallyFiltered) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return map;
  }, [globallyFiltered]);

  const popularPrograms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of globallyFiltered) {
      counts.set(s.programSlug, (counts.get(s.programSlug) ?? 0) + 1);
    }
    return programs
      .map((p) => ({ program: p, count: counts.get(p.slug) ?? 0 }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [globallyFiltered, programs]);

  function handleDateChange(date: string) {
    const next = new URLSearchParams(searchParams);
    next.set('date', date);
    setSearchParams(next, { replace: true });
  }

  function handleCategoriesChange(nextCategories: Category[]) {
    const next = new URLSearchParams(searchParams);
    const serialized = serializeCategoriesParam(nextCategories);
    if (serialized) {
      next.set('categories', serialized);
    } else {
      next.delete('categories');
    }
    setSearchParams(next, { replace: true });
  }

  function handleCategoryCardToggle(cat: Category) {
    handleCategoriesChange(toggleCategorySelection(selectedCategories, cat));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      {/* Hero */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Find a kids drop-in in Toronto today
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Swims, skates, indoor playgrounds, open gyms, and Toronto Public Library storytimes —
              all in one place, filtered for ages 0–12 and families.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/programs"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-teal-700"
            >
              Browse all programs
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/venues"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:border-teal-300 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Explore venues
            </Link>
          </div>
        </div>

        {meta && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>{meta.counts.pfrVenues} community centres</span>
            <span aria-hidden="true">·</span>
            <span>{meta.counts.tplVenues} library branches</span>
            <span aria-hidden="true">·</span>
            <span>{meta.counts.programs} kids programs</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortRange(meta.startDate, meta.endDate)}</span>
          </div>
        )}
      </section>

      {/* Browse by Activity (multi-select toggle cards) */}
      <section aria-labelledby="browse-activity-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2
              id="browse-activity-heading"
              className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Filter by activity
            </h2>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              (pick one or more, or leave unselected for all)
            </span>
          </div>
          {selectedCategories.length > 0 && (
            <div className="flex items-center gap-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleCategoriesChange([])}
                className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              >
                Show all activities
              </button>
              <button
                type="button"
                onClick={() => scheduleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="text-teal-700 hover:underline dark:text-teal-400"
              >
                Jump to schedule &darr;
              </button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((cat) => {
            const info = CATEGORY_META[cat];
            const count = countsByCategory.get(cat) ?? 0;
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                id={`home-category-card-${cat.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                type="button"
                aria-pressed={active}
                onClick={() => handleCategoryCardToggle(cat)}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-teal-600 bg-teal-50/80 shadow-xs ring-1 ring-teal-500/30 dark:border-teal-500 dark:bg-teal-950/50'
                    : 'border-slate-200/90 bg-white hover:border-teal-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl" aria-hidden="true">
                      {info.emoji}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {active && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {count.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {cat}
                  </div>
                  <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                    {info.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular programs */}
      {popularPrograms.length > 0 && (
        <section aria-labelledby="popular-programs-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="popular-programs-heading"
              className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Popular kids programs
            </h2>
            <Link
              to="/programs"
              className="text-xs font-bold text-teal-700 hover:underline dark:text-teal-400"
            >
              View all programs &rarr;
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {popularPrograms.map(({ program, count }) => (
              <Link
                key={program.slug}
                to={`/programs/${program.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:border-teal-400 hover:bg-teal-50/60 hover:text-teal-900 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-600"
              >
                <span aria-hidden="true">{program.emoji}</span>
                <span>{program.title}</span>
                <span className="text-slate-400 dark:text-slate-500">{count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Today's & Upcoming Schedule */}
      <section ref={scheduleRef} id="schedule" aria-labelledby="schedule-heading" className="space-y-4 scroll-mt-20">
        <div className="flex items-baseline justify-between">
          <h2
            id="schedule-heading"
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Upcoming schedule
          </h2>
        </div>

        <ScheduleExplorer
          scopedSessions={sessions}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          showCategoryFilter
          selectedCategories={selectedCategories}
          onCategoriesChange={handleCategoriesChange}
        />
      </section>
    </div>
  );
}
