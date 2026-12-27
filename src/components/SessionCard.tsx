import { Link } from 'react-router-dom';
import { Clock, ExternalLink, MapPin, Navigation, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, formatTimeRange } from '../lib/filters';
import { formatDistance, getVenueDistanceKm, googleMapsDirectionsUrl } from '../lib/geo';
import type { Session, Venue } from '../types';

interface SessionCardProps {
  session: Session;
  venue: Venue | undefined;
  hideProgramLink?: boolean;
  hideVenueLink?: boolean;
}

export function SessionCard({
  session,
  venue,
  hideProgramLink = false,
  hideVenueLink = false,
}: SessionCardProps) {
  const { userLocation, favouriteVenues, toggleFavouriteVenue } = useApp();
  const catMeta = CATEGORY_META[session.category];
  const distKm = getVenueDistanceKm(venue, userLocation);
  const distLabel = formatDistance(distKm);
  const isFav = venue ? favouriteVenues.has(venue.id) : false;

  return (
    <article className="group flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Top line: Category dot + Title + Time */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${catMeta.dotClass}`} aria-hidden="true" />
          {hideProgramLink ? (
            <h3 className="text-sm font-bold text-slate-900 sm:text-[15px] dark:text-white">
              {session.title}
            </h3>
          ) : (
            <Link
              to={`/programs/${session.programSlug}?date=${session.date}`}
              className="text-sm font-bold text-slate-900 hover:text-teal-700 sm:text-[15px] dark:text-white dark:hover:text-teal-400"
            >
              {session.title}
            </Link>
          )}

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatTimeRange(session.startMin, session.endMin)}
          </span>
        </div>

        {/* Venue & Location line */}
        {venue && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            {hideVenueLink ? (
              <span className="font-semibold text-slate-800 dark:text-slate-200">{venue.name}</span>
            ) : (
              <Link
                to={`/venues/${venue.slug}`}
                className="font-semibold text-slate-800 hover:text-teal-700 hover:underline dark:text-slate-200 dark:hover:text-teal-400"
              >
                {venue.name}
              </Link>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {venue.neighbourhood}
              {venue.neighbourhood !== venue.district ? ` · ${venue.district}` : ''}
            </span>
            {distLabel && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                <MapPin className="h-3 w-3" />
                {distLabel}
              </span>
            )}
          </div>
        )}

        {/* Badges line */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {session.ageLabel}
          </span>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              session.source === 'tpl'
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
            }`}
          >
            {session.source === 'tpl' ? 'Library' : 'Community Centre'}
          </span>

          {session.dropIn ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Drop-in
            </span>
          ) : (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {session.registrationFull ? 'Free registration · Full' : 'Free registration'}
            </span>
          )}

          {session.language && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {session.language}
            </span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
        <div className="flex items-center gap-1.5">
          {venue && (
            <button
              type="button"
              onClick={() => toggleFavouriteVenue(venue.id)}
              aria-label={isFav ? `Remove ${venue.name} from favourites` : `Save ${venue.name} to favourites`}
              title={isFav ? 'Saved venue' : 'Save venue'}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                isFav
                  ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-amber-300 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          )}

          {venue && (
            <a
              href={googleMapsDirectionsUrl(venue)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950"
            >
              <Navigation className="h-3.5 w-3.5" />
              Directions
            </a>
          )}
        </div>

        {session.eventUrl && (
          <a
            href={session.eventUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline dark:text-rose-400"
          >
            TPL event details
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
}
