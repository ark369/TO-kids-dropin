import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildDateWindow,
  CATEGORIES,
  CATEGORY_META,
  DISTRICTS,
  filterSessions,
  formatDateHeading,
  getTimeSlot,
  toggleCategorySelection,
} from '../lib/filters';
import { getVenueDistanceKm } from '../lib/geo';
import type { Category, Session, SortMode, TimeSlot, Venue } from '../types';
import { DateStrip } from './DateStrip';
import { SessionCard } from './SessionCard';
import { ScheduleMap } from './ScheduleMap';

interface ScheduleExplorerProps {
  /** Base sessions already scoped to a program or venue, or all sessions on Home */
  scopedSessions: Session[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  showCategoryFilter?: boolean;
  hideProgramLink?: boolean;
  hideVenueLink?: boolean;
  hideVenueFilters?: boolean;
  /** Controlled multi-category selection (empty array = All categories) */
  selectedCategories?: Category[];
  onCategoriesChange?: (categories: Category[]) => void;
}

const TIME_SLOTS: { id: TimeSlot; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
];

export function ScheduleExplorer({
  scopedSessions,
  selectedDate,
  onDateChange,
  showCategoryFilter = false,
  hideProgramLink = false,
  hideVenueLink = false,
  hideVenueFilters = false,
  selectedCategories: controlledCategories,
  onCategoriesChange,
}: ScheduleExplorerProps) {
  const {
    meta,
    venueById,
    todayIso,
    nowMinutes,
    sourceFilter,
    dropInOnly,
    kidAges,
    agePreset,
    userLocation,
    favouriteVenues,
  } = useApp();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [internalCategories, setInternalCategories] = useState<Category[]>([]);
  const [timeSlot, setTimeSlot] = useState<TimeSlot | 'all'>('all');
  const [district, setDistrict] = useState<string>('all');
  const [venueId, setVenueId] = useState<string>('all');
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [showPast, setShowPast] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>(() => (userLocation ? 'distance' : 'time'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [venueSearch, setVenueSearch] = useState('');

  const activeCategories = controlledCategories ?? internalCategories;
  const setCategories = (next: Category[]) => {
    if (onCategoriesChange) {
      onCategoriesChange(next);
    } else {
      setInternalCategories(next);
    }
  };
  const handleToggleCategory = (cat: Category) => {
    setCategories(toggleCategorySelection(activeCategories, cat));
  };

  // Default to distance sort automatically when user sets a location for the first time
  useEffect(() => {
    if (userLocation) {
      setSortMode('distance');
    } else {
      setSortMode('time');
    }
  }, [userLocation]);

  const dates = useMemo(() => {
    if (!meta) return [selectedDate];
    return buildDateWindow(meta.startDate, meta.endDate);
  }, [meta, selectedDate]);

  // Sessions matching all non-date, non-category filters (used for live category pill counts on selectedDate)
  const matchingWithoutCategory = useMemo(
    () =>
      filterSessions(scopedSessions, venueById, {
        sourceFilter,
        dropInOnly,
        kidAges,
        agePreset,
        timeSlot,
        district: hideVenueFilters ? 'all' : district,
        venueId: hideVenueFilters ? 'all' : venueId,
        favouritesOnly: hideVenueFilters ? false : favouritesOnly,
        favouriteVenues,
        search,
        showPast,
        todayIso,
        nowMinutes,
      }),
    [
      scopedSessions,
      venueById,
      sourceFilter,
      dropInOnly,
      kidAges,
      agePreset,
      timeSlot,
      hideVenueFilters,
      district,
      venueId,
      favouritesOnly,
      favouriteVenues,
      search,
      showPast,
      todayIso,
      nowMinutes,
    ]
  );

  // Per-category counts for the currently selected date (so parents see what's available before toggling)
  const categoryCountsForDay = useMemo(() => {
    const map = new Map<Category, number>();
    let total = 0;
    for (const s of matchingWithoutCategory) {
      if (s.date !== selectedDate) continue;
      total += 1;
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return { map, total };
  }, [matchingWithoutCategory, selectedDate]);

  // Apply multi-category filter across all dates for the 28-day strip counts
  const matchingAcrossDates = useMemo(() => {
    if (!showCategoryFilter || activeCategories.length === 0) return matchingWithoutCategory;
    return matchingWithoutCategory.filter((s) => activeCategories.includes(s.category));
  }, [matchingWithoutCategory, showCategoryFilter, activeCategories]);

  const countsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of matchingAcrossDates) {
      map.set(s.date, (map.get(s.date) ?? 0) + 1);
    }
    return map;
  }, [matchingAcrossDates]);

  const daySessions = useMemo(() => {
    const list = matchingAcrossDates.filter((s) => s.date === selectedDate);
    if (sortMode === 'distance' && userLocation) {
      return [...list].sort((a, b) => {
        const da = getVenueDistanceKm(venueById.get(a.venueId), userLocation) ?? 9999;
        const db = getVenueDistanceKm(venueById.get(b.venueId), userLocation) ?? 9999;
        return da - db || a.startMin - b.startMin;
      });
    }
    return [...list].sort((a, b) => a.startMin - b.startMin || a.title.localeCompare(b.title));
  }, [matchingAcrossDates, selectedDate, sortMode, userLocation, venueById]);

  // Compute prev/next non-empty dates for empty-day jump buttons
  const { prevNonEmpty, nextNonEmpty } = useMemo(() => {
    let prev: string | null = null;
    let next: string | null = null;
    for (const d of dates) {
      if ((countsByDate.get(d) ?? 0) === 0) continue;
      if (d < selectedDate) prev = d;
      if (d > selectedDate && !next) next = d;
    }
    return { prevNonEmpty: prev, nextNonEmpty: next };
  }, [dates, countsByDate, selectedDate]);

  // Available venues in this scope (for the Filters drawer venue picker)
  const scopedVenues = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of scopedSessions) {
      counts.set(s.venueId, (counts.get(s.venueId) ?? 0) + 1);
    }
    const list: { venue: Venue; count: number }[] = [];
    for (const [id, count] of counts.entries()) {
      const v = venueById.get(id);
      if (v) list.push({ venue: v, count });
    }
    return list.sort((a, b) => a.venue.name.localeCompare(b.venue.name));
  }, [scopedSessions, venueById]);

  const filteredDrawerVenues = useMemo(() => {
    const q = venueSearch.trim().toLowerCase();
    if (!q) return scopedVenues.slice(0, 40);
    return scopedVenues
      .filter(
        ({ venue }) =>
          venue.name.toLowerCase().includes(q) ||
          venue.neighbourhood.toLowerCase().includes(q) ||
          venue.district.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [scopedVenues, venueSearch]);

  // Map data for selected date
  const { mapVenues, sessionsByVenue } = useMemo(() => {
    const byVenue = new Map<string, Session[]>();
    const vList: Venue[] = [];
    for (const s of daySessions) {
      let arr = byVenue.get(s.venueId);
      if (!arr) {
        arr = [];
        byVenue.set(s.venueId, arr);
        const v = venueById.get(s.venueId);
        if (v) vList.push(v);
      }
      arr.push(s);
    }
    return { mapVenues: vList, sessionsByVenue: byVenue };
  }, [daySessions, venueById]);

  const activeDrawerCount =
    (district !== 'all' ? 1 : 0) +
    (venueId !== 'all' ? 1 : 0) +
    (favouritesOnly ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const groupedByTime = useMemo(() => {
    const groups: Record<TimeSlot, Session[]> = { morning: [], afternoon: [], evening: [] };
    for (const s of daySessions) {
      groups[getTimeSlot(s.startMin)].push(s);
    }
    return groups;
  }, [daySessions]);

  const isToday = selectedDate === todayIso;

  return (
    <div className="space-y-4">
      {/* 28-day horizontal date strip */}
      <DateStrip
        dates={dates}
        selectedDate={selectedDate}
        todayIso={todayIso}
        countsByDate={countsByDate}
        onSelect={onDateChange}
      />

      {/* Controls toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Multi-select category inline filter (on Home / Venues) */}
          {showCategoryFilter && (
            <div role="group" aria-label="Filter by activity categories" className="flex flex-wrap items-center gap-1.5">
              <button
                id="schedule-cat-all"
                type="button"
                aria-pressed={activeCategories.length === 0}
                onClick={() => setCategories([])}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeCategories.length === 0
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <span>All</span>
                <span
                  className={`text-[11px] ${
                    activeCategories.length === 0
                      ? 'text-slate-300 dark:text-slate-600'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {categoryCountsForDay.total}
                </span>
              </button>
              {CATEGORIES.map((cat) => {
                const selected = activeCategories.includes(cat);
                const count = categoryCountsForDay.map.get(cat) ?? 0;
                const info = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    id={`schedule-cat-${cat.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleCategory(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-teal-600 text-white shadow-2xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-teal-700'
                    }`}
                  >
                    {selected ? (
                      <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <span aria-hidden="true">{info.emoji}</span>
                    )}
                    <span>{cat}</span>
                    <span
                      className={`text-[11px] ${
                        selected ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Time quick-filter pills */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setTimeSlot('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                timeSlot === 'all'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Any time
            </button>
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => setTimeSlot(slot.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  timeSlot === slot.id
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>

          {!hideVenueFilters && favouriteVenues.size > 0 && (
            <button
              type="button"
              onClick={() => setFavouritesOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                favouritesOnly
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${favouritesOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
              Saved ({favouriteVenues.size})
            </button>
          )}
        </div>

        {/* Right side: List/Map toggle, Sort, Filters Drawer */}
        <div className="flex flex-wrap items-center gap-2">
          {/* List / Map toggle */}
          {!hideVenueFilters && (
            <div
              role="group"
              aria-label="Schedule layout view"
              className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
            >
              <button
                id="view-toggle-list"
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                id="view-toggle-map"
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'map'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
            </div>
          )}

          {/* Sort toggle (enabled when location is set) */}
          {!hideVenueFilters && userLocation && viewMode === 'list' && (
            <button
              id="sort-mode-toggle"
              type="button"
              onClick={() => setSortMode((m) => (m === 'distance' ? 'time' : 'distance'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Sort: {sortMode === 'distance' ? 'Nearest' : 'Time'}
            </button>
          )}

          {/* Filters drawer button */}
          <button
            id="open-filters-drawer"
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
            {activeDrawerCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                {activeDrawerCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Day summary header + Show Past switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-slate-800">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            {formatDateHeading(selectedDate, todayIso)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {daySessions.length} {daySessions.length === 1 ? 'session' : 'sessions'}
            {showCategoryFilter && activeCategories.length > 0
              ? ` · ${activeCategories.join(', ')}`
              : showCategoryFilter
                ? ' · All categories'
                : ' matching your filters'}
            {userLocation && sortMode === 'distance' && viewMode === 'list' ? ' · sorted nearest first' : ''}
          </p>
        </div>

        {isToday && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={showPast}
              onChange={(e) => setShowPast(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-teal-600"
            />
            Show past sessions
          </label>
        )}
      </div>

      {/* Results: Map or List or Empty state */}
      {daySessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No matching sessions on {formatDateHeading(selectedDate, todayIso)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try switching dates or loosening your age, area, or drop-in filters.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {prevNonEmpty && (
              <button
                type="button"
                onClick={() => onDateChange(prevNonEmpty)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous date with sessions
              </button>
            )}
            {nextNonEmpty && (
              <button
                type="button"
                onClick={() => onDateChange(nextNonEmpty)}
                className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Next date with sessions
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'map' && !hideVenueFilters ? (
        <ScheduleMap
          venues={mapVenues}
          sessionsByVenue={sessionsByVenue}
          userLocation={userLocation}
        />
      ) : sortMode === 'distance' && userLocation ? (
        <div className="space-y-2.5">
          {daySessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              venue={venueById.get(session.venueId)}
              hideProgramLink={hideProgramLink}
              hideVenueLink={hideVenueLink}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {TIME_SLOTS.map((slot) => {
            const items = groupedByTime[slot.id];
            if (items.length === 0) return null;
            return (
              <div key={slot.id} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {slot.label}
                  </h3>
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {items.map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      venue={venueById.get(session.venueId)}
                      hideProgramLink={hideProgramLink}
                      hideVenueLink={hideVenueLink}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-over Filters Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            role="dialog"
            aria-label="Filter schedule"
            className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Filters</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* Search within schedule */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Search this schedule
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Activity, centre, branch, neighbourhood..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Categories (multi-select) */}
              {showCategoryFilter && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Categories (multi-select)
                    </span>
                    {activeCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCategories([])}
                        className="text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
                      >
                        All
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCategories([])}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        activeCategories.length === 0
                          ? 'bg-teal-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      All categories
                    </button>
                    {CATEGORIES.map((cat) => {
                      const selected = activeCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleToggleCategory(cat)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                            selected
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {selected ? <Check className="h-3 w-3 stroke-[3]" /> : <span>{CATEGORY_META[cat].emoji}</span>}
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* District / Area */}
              {!hideVenueFilters && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    District / Area
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDistrict('all')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        district === 'all'
                          ? 'bg-teal-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      All Toronto
                    </button>
                    {DISTRICTS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDistrict(d)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          district === d
                            ? 'bg-teal-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Venue picker */}
              {!hideVenueFilters && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Venue ({scopedVenues.length})
                    </span>
                    {venueId !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setVenueId('all')}
                        className="text-xs font-semibold text-teal-600 hover:underline dark:text-teal-400"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="search"
                    value={venueSearch}
                    onChange={(e) => setVenueSearch(e.target.value)}
                    placeholder="Filter venues by name..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-1.5 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setVenueId('all')}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${
                        venueId === 'all'
                          ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      All venues
                    </button>
                    {filteredDrawerVenues.map(({ venue, count }) => (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => setVenueId(venue.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          venueId === venue.id
                            ? 'bg-teal-50 font-bold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{venue.name}</span>
                        <span className="shrink-0 text-[11px] text-slate-400">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Favourites only */}
              {!hideVenueFilters && (
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200">
                  <span>Saved favourite venues only</span>
                  <input
                    type="checkbox"
                    checked={favouritesOnly}
                    onChange={(e) => setFavouritesOnly(e.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setCategories([]);
                  setDistrict('all');
                  setVenueId('all');
                  setFavouritesOnly(false);
                  setSearch('');
                  setTimeSlot('all');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Done
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
