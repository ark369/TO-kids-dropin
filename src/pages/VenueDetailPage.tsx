import { useEffect, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, ExternalLink, MapPin, Navigation, Phone, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDistance, getVenueDistanceKm, googleMapsDirectionsUrl } from '../lib/geo';
import { ScheduleExplorer } from '../components/ScheduleExplorer';

export function VenueDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    meta,
    venueBySlug,
    programBySlug,
    sessions,
    todayIso,
    userLocation,
    favouriteVenues,
    toggleFavouriteVenue,
  } = useApp();

  const venue = slug ? venueBySlug.get(slug) : undefined;

  useEffect(() => {
    if (venue) {
      document.title = `${venue.name} Kids Drop-In Schedule — TO Kids Drop-In`;
    }
  }, [venue]);

  const scopedSessions = useMemo(
    () => (venue ? sessions.filter((s) => s.venueId === venue.id) : []),
    [sessions, venue]
  );

  const offeredPrograms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of scopedSessions) {
      counts.set(s.programSlug, (counts.get(s.programSlug) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([pSlug, count]) => ({ program: programBySlug.get(pSlug), count }))
      .filter((x) => Boolean(x.program))
      .sort((a, b) => b.count - a.count);
  }, [scopedSessions, programBySlug]);

  const defaultDate = useMemo(() => {
    if (!meta) return todayIso;
    if (todayIso >= meta.startDate && todayIso <= meta.endDate) return todayIso;
    return meta.startDate;
  }, [meta, todayIso]);

  const selectedDate = searchParams.get('date') || defaultDate;

  function handleDateChange(date: string) {
    const next = new URLSearchParams(searchParams);
    next.set('date', date);
    setSearchParams(next, { replace: true });
  }

  if (!venue) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Venue not found</h1>
        <Link
          to="/venues"
          className="mt-5 inline-flex rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
        >
          Back to venues
        </Link>
      </div>
    );
  }

  const isFav = favouriteVenues.has(venue.id);
  const dist = formatDistance(getVenueDistanceKm(venue, userLocation));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-400">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/venues" className="hover:text-teal-700 dark:hover:text-teal-400">
          Venues
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-slate-800 dark:text-slate-200">{venue.name}</span>
      </nav>

      {/* Venue Info Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  venue.source === 'tpl'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                }`}
              >
                {venue.source === 'tpl' ? 'Toronto Public Library' : 'Community Centre'}
              </span>
              {dist && (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  <MapPin className="h-3 w-3" />
                  {dist} away
                </span>
              )}
              {venue.kidsStop && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  KidsStop Early Literacy Centre
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {venue.name}
            </h1>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              {venue.address || `${venue.neighbourhood}, ${venue.district}`}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {venue.neighbourhood} · {venue.district}
              </span>
              {venue.phone && (
                <a
                  href={`tel:${venue.phone.replace(/[^0-9+]/g, '')}`}
                  className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-400"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {venue.phone}
                </a>
              )}
              {venue.parking && venue.parking !== '0' && (
                <span>Public parking spaces: {venue.parking}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavouriteVenue(venue.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                isFav
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
              {isFav ? 'Saved' : 'Save venue'}
            </button>

            <a
              href={googleMapsDirectionsUrl(venue)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Navigation className="h-3.5 w-3.5" />
              Directions
            </a>

            {venue.officialUrl && (
              <a
                href={venue.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Official site
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Programs offered at this venue */}
        {offeredPrograms.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kids programs at this venue
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {offeredPrograms.map(({ program, count }) =>
                program ? (
                  <Link
                    key={program.slug}
                    to={`/programs/${program.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-800 hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <span>{program.emoji}</span>
                    <span>{program.title}</span>
                    <span className="text-slate-400">{count}</span>
                  </Link>
                ) : null
              )}
            </div>
          </div>
        )}
      </section>

      {/* Schedule at this venue */}
      <ScheduleExplorer
        scopedSessions={scopedSessions}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        showCategoryFilter
        hideVenueLink
        hideVenueFilters
      />
    </div>
  );
}
