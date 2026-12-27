import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Map as MapIcon, MapPin, Search, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DISTRICTS, filterSessions } from '../lib/filters';
import { formatDistance, getVenueDistanceKm } from '../lib/geo';
import type { Venue } from '../types';
import { ScheduleMap } from '../components/ScheduleMap';

export function VenuesPage() {
  const {
    venues,
    sessions,
    venueById,
    sourceFilter,
    dropInOnly,
    kidAges,
    agePreset,
    userLocation,
    favouriteVenues,
    toggleFavouriteVenue,
  } = useApp();

  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState<string>('all');
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  useEffect(() => {
    document.title = 'Toronto Community Centres & Library Branches — TO Kids Drop-In';
  }, []);

  // Count matching sessions per venue
  const sessionCountsByVenue = useMemo(() => {
    const filtered = filterSessions(sessions, venueById, {
      sourceFilter,
      dropInOnly,
      kidAges,
      agePreset,
    });
    const map = new Map<string, number>();
    for (const s of filtered) {
      map.set(s.venueId, (map.get(s.venueId) ?? 0) + 1);
    }
    return map;
  }, [sessions, venueById, sourceFilter, dropInOnly, kidAges, agePreset]);

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = venues.filter((v) => {
      if (sourceFilter !== 'all' && v.source !== sourceFilter) return false;
      if (district !== 'all' && v.district !== district) return false;
      if (favouritesOnly && !favouriteVenues.has(v.id)) return false;
      if (q) {
        const hay = `${v.name} ${v.neighbourhood} ${v.district} ${v.address} ${v.postalCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (userLocation) {
      return [...list].sort((a, b) => {
        const da = getVenueDistanceKm(a, userLocation) ?? 9999;
        const db = getVenueDistanceKm(b, userLocation) ?? 9999;
        return da - db || a.name.localeCompare(b.name);
      });
    }
    return list;
  }, [venues, sourceFilter, district, favouritesOnly, favouriteVenues, query, userLocation]);

  const groupedByDistrict = useMemo(() => {
    const map = new Map<string, Venue[]>();
    for (const d of DISTRICTS) {
      const items = filteredVenues.filter((v) => v.district === d);
      if (items.length > 0) map.set(d, items);
    }
    return map;
  }, [filteredVenues]);

  function renderVenueCard(venue: Venue) {
    const isFav = favouriteVenues.has(venue.id);
    const count = sessionCountsByVenue.get(venue.id) ?? 0;
    const dist = formatDistance(getVenueDistanceKm(venue, userLocation));

    return (
      <article
        key={venue.id}
        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all hover:border-teal-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
      >
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/venues/${venue.slug}`}
              className="text-sm font-extrabold leading-snug text-slate-900 hover:text-teal-700 dark:text-white dark:hover:text-teal-400"
            >
              {venue.name}
            </Link>
            <button
              type="button"
              onClick={() => toggleFavouriteVenue(venue.id)}
              aria-label={isFav ? `Remove ${venue.name} from favourites` : `Save ${venue.name}`}
              className={`shrink-0 rounded-lg p-1 transition-colors ${
                isFav
                  ? 'text-amber-500'
                  : 'text-slate-300 hover:text-amber-500 dark:text-slate-600'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {venue.address || `${venue.neighbourhood} · ${venue.district}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                venue.source === 'tpl'
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
              }`}
            >
              {venue.source === 'tpl' ? 'Library' : 'Centre'}
            </span>
            {dist && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <MapPin className="h-3 w-3" />
                {dist}
              </span>
            )}
            {venue.kidsStop && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                KidsStop
              </span>
            )}
          </div>

          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {count} {count === 1 ? 'session' : 'sessions'}
          </span>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Toronto Centres &amp; Library Branches
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {filteredVenues.length} {filteredVenues.length === 1 ? 'venue' : 'venues'} hosting kids drop-in programs
          {userLocation ? ' · sorted nearest first' : ''}
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="venues-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search community centres, libraries, neighbourhoods, streets..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFavouritesOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              favouritesOnly
                ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${favouritesOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
            Saved ({favouriteVenues.size})
          </button>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'list'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'map'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* District filter pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setDistrict('all')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            district === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          All Toronto
        </button>
        {DISTRICTS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDistrict(d)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              district === d
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Content: Map or List */}
      {filteredVenues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-sm font-bold text-slate-900 dark:text-white">No venues match your filters</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search or saved-only filter.
          </p>
        </div>
      ) : viewMode === 'map' ? (
        <ScheduleMap venues={filteredVenues} userLocation={userLocation} heightClass="h-[540px]" />
      ) : userLocation ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVenues.map(renderVenueCard)}
        </div>
      ) : (
        <div className="space-y-8">
          {[...groupedByDistrict.entries()].map(([distName, items]) => (
            <section key={distName} className="space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {distName}
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {items.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(renderVenueCard)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
