import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LayoutGrid, List, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES,
  CATEGORY_META,
  filterSessions,
  formatMinutes,
  formatShortRange,
} from '../lib/filters';
import { formatDistance, getVenueDistanceKm } from '../lib/geo';
import type { Category, ProgramSummary, Session } from '../types';

interface ProgramStats {
  program: ProgramSummary;
  totalCount: number;
  todayCount: number;
  nextSession: Session | null;
}

export function ProgramsPage() {
  const {
    meta,
    programs,
    sessions,
    venueById,
    todayIso,
    nowMinutes,
    sourceFilter,
    dropInOnly,
    kidAges,
    agePreset,
    userLocation,
    recentPrograms,
    clearRecentPrograms,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [layout, setLayout] = useState<'list' | 'compact'>('list');

  useEffect(() => {
    document.title = 'All Kids Drop-In Programs in Toronto — TO Kids Drop-In';
  }, []);

  const filteredSessions = useMemo(
    () =>
      filterSessions(sessions, venueById, {
        sourceFilter,
        dropInOnly,
        kidAges,
        agePreset,
      }),
    [sessions, venueById, sourceFilter, dropInOnly, kidAges, agePreset]
  );

  // Compute live per-program stats (respecting kid ages, source, drop-in toggle, and nearest next session)
  const programStats = useMemo(() => {
    const bySlug = new Map<string, Session[]>();
    for (const s of filteredSessions) {
      let arr = bySlug.get(s.programSlug);
      if (!arr) {
        arr = [];
        bySlug.set(s.programSlug, arr);
      }
      arr.push(s);
    }

    const q = query.trim().toLowerCase();
    const list: ProgramStats[] = [];

    for (const p of programs) {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) continue;
      if (q && !p.title.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) continue;

      const matching = bySlug.get(p.slug) ?? [];
      if (matching.length === 0) continue;

      const todayUpcoming = matching.filter(
        (s) => s.date === todayIso && s.endMin >= nowMinutes
      );
      const upcoming = matching.filter(
        (s) => s.date > todayIso || (s.date === todayIso && s.endMin >= nowMinutes)
      );

      let nextSession: Session | null = null;
      if (upcoming.length > 0) {
        if (userLocation) {
          // Prefer earliest date, then closest venue on that date
          const firstDate = upcoming[0].date;
          const sameDay = upcoming.filter((s) => s.date === firstDate);
          sameDay.sort(
            (a, b) =>
              (getVenueDistanceKm(venueById.get(a.venueId), userLocation) ?? 999) -
                (getVenueDistanceKm(venueById.get(b.venueId), userLocation) ?? 999) ||
              a.startMin - b.startMin
          );
          nextSession = sameDay[0];
        } else {
          nextSession = upcoming[0];
        }
      }

      list.push({
        program: p,
        totalCount: matching.length,
        todayCount: todayUpcoming.length,
        nextSession,
      });
    }

    return list;
  }, [filteredSessions, programs, selectedCategory, query, todayIso, nowMinutes, userLocation, venueById]);

  const statsBySlug = useMemo(
    () => new Map(programStats.map((s) => [s.program.slug, s])),
    [programStats]
  );

  const recentItems = useMemo(
    () =>
      recentPrograms
        .map((slug) => statsBySlug.get(slug))
        .filter((x): x is ProgramStats => Boolean(x)),
    [recentPrograms, statsBySlug]
  );

  const groupedByCategory = useMemo(() => {
    const groups = new Map<Category, ProgramStats[]>();
    for (const cat of CATEGORIES) {
      const items = programStats
        .filter((s) => s.program.category === cat)
        .sort((a, b) => b.totalCount - a.totalCount);
      if (items.length > 0) groups.set(cat, items);
    }
    return groups;
  }, [programStats]);

  function renderNextSummary(s: Session | null) {
    if (!s) return null;
    const venue = venueById.get(s.venueId);
    const dist = formatDistance(getVenueDistanceKm(venue, userLocation));
    const dayLabel = s.date === todayIso ? 'Today' : s.date;
    return (
      <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Next: <strong className="font-semibold text-slate-700 dark:text-slate-200">{dayLabel} {formatMinutes(s.startMin)}</strong>
        </span>
        {venue && (
          <>
            <span aria-hidden="true">·</span>
            <span className="truncate">{venue.name}</span>
          </>
        )}
        {dist && (
          <span className="inline-flex items-center gap-0.5 font-semibold text-teal-700 dark:text-teal-400">
            <MapPin className="h-3 w-3" />
            {dist}
          </span>
        )}
      </span>
    );
  }

  return (
    <div id="programs-top" className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Toronto Kids Drop-In Programs
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {meta ? `${formatShortRange(meta.startDate, meta.endDate)} · ` : ''}
          Showing {programStats.length} of {programs.length} kids &amp; family programs
        </p>
      </div>

      {/* Search + Category Pills + Layout Toggle */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="programs-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search programs (e.g. swim, skate, playground, storytime, STEM)..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* List vs Compact layout toggle */}
          <div
            role="group"
            aria-label="Programs layout"
            className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-0.5 sm:self-auto dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              id="programs-layout-list"
              type="button"
              onClick={() => setLayout('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                layout === 'list'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              id="programs-layout-compact"
              type="button"
              onClick={() => setLayout('compact')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                layout === 'compact'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Compact
            </button>
          </div>
        </div>

        {/* Category jump pills */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            All ({programStats.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = groupedByCategory.get(cat)?.length ?? 0;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span className="mr-1" aria-hidden="true">
                  {CATEGORY_META[cat].emoji}
                </span>
                {cat}
                {selectedCategory === 'all' ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Your recently viewed programs */}
      {recentItems.length > 0 && !query.trim() && selectedCategory === 'all' && (
        <section className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Your programs
            </h2>
            <button
              type="button"
              onClick={clearRecentPrograms}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentItems.map(({ program, totalCount }) => (
              <Link
                key={program.slug}
                to={`/programs/${program.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
              >
                <span>{program.emoji}</span>
                <span>{program.title}</span>
                <span className="text-teal-700/70 dark:text-teal-400">{totalCount}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Program Sections */}
      {groupedByCategory.size === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-sm font-bold text-slate-900 dark:text-white">No programs match your filters</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search, changing the source filter, or adjusting your kids&apos; ages above.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {[...groupedByCategory.entries()].map(([cat, items]) => (
            <section key={cat} id={cat.toLowerCase().replace(/[^a-z]+/g, '-')} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800">
                <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  <span aria-hidden="true">{CATEGORY_META[cat].emoji}</span>
                  {cat}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {items.length}
                  </span>
                </h2>
                <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
                  {CATEGORY_META[cat].description}
                </span>
              </div>

              {layout === 'compact' ? (
                <div className="flex flex-wrap gap-2">
                  {items.map(({ program, totalCount }) => (
                    <Link
                      key={program.slug}
                      to={`/programs/${program.slug}`}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition-all hover:border-teal-400 hover:bg-teal-50/60 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-600"
                    >
                      <span aria-hidden="true">{program.emoji}</span>
                      <span>{program.title}</span>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {totalCount}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {items.map(({ program, totalCount, todayCount, nextSession }) => (
                    <Link
                      key={program.slug}
                      to={`/programs/${program.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all hover:border-teal-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xl" aria-hidden="true">
                            {program.emoji}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900 group-hover:text-teal-700 sm:text-base dark:text-white dark:group-hover:text-teal-400">
                            {program.title}
                          </span>
                          {todayCount > 0 && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                              {todayCount} today
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {totalCount.toLocaleString()} {totalCount === 1 ? 'session' : 'sessions'}
                          </span>
                          {nextSession && (
                            <>
                              <span aria-hidden="true">·</span>
                              {renderNextSummary(nextSession)}
                            </>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
