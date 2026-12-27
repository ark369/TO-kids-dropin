import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { formatTimeRange } from '../lib/filters';
import { formatDistance, getVenueDistanceKm, googleMapsDirectionsUrl } from '../lib/geo';
import type { Session, UserLocation, Venue } from '../types';

interface ScheduleMapProps {
  venues: Venue[];
  sessionsByVenue?: Map<string, Session[]>;
  userLocation: UserLocation | null;
  heightClass?: string;
}

const TORONTO_CENTER: [number, number] = [43.7001, -79.3963];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function ScheduleMap({
  venues,
  sessionsByVenue,
  userLocation,
  heightClass = 'h-[480px]',
}: ScheduleMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const navigate = useNavigate();

  const mappableVenues = useMemo(
    () => venues.filter((v) => v.lat !== null && v.lng !== null),
    [venues]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: TORONTO_CENTER,
      zoom: 11,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    // Handle internal venue links inside Leaflet popups via SPA navigation
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest<HTMLAnchorElement>('a[data-venue-slug]');
      if (target) {
        e.preventDefault();
        const slug = target.getAttribute('data-venue-slug');
        if (slug) navigate(`/venues/${slug}`);
      }
    };
    el.addEventListener('click', handleClick);

    // Ensure Leaflet measures container properly after initial paint
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      el.removeEventListener('click', handleClick);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [navigate]);

  // Render markers whenever venues/sessions/location change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([]);

    if (userLocation) {
      const userMarker = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        fillColor: '#2563eb',
        color: '#ffffff',
        weight: 3,
        opacity: 1,
        fillOpacity: 1,
      }).bindPopup(
        `<div style="font-size:12px;font-weight:700;">Your location</div><div style="font-size:11px;opacity:0.8;">${escapeHtml(userLocation.label)}</div>`
      );
      userMarker.addTo(group);
      bounds.extend([userLocation.lat, userLocation.lng]);
    }

    for (const venue of mappableVenues) {
      if (venue.lat === null || venue.lng === null) continue;
      const venueSessions = sessionsByVenue?.get(venue.id) ?? [];
      const count = venueSessions.length;
      const isLibrary = venue.source === 'tpl';
      const bg = isLibrary ? '#e11d48' : '#0d9488';
      const label = count > 0 ? String(count) : isLibrary ? 'L' : 'C';

      const icon = L.divIcon({
        className: 'custom-venue-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 6px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,0.3);">${label}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const distLabel = formatDistance(getVenueDistanceKm(venue, userLocation));
      const previewList = venueSessions
        .slice(0, 5)
        .map(
          (s) =>
            `<li style="margin:4px 0;font-size:12px;line-height:1.35;"><strong>${escapeHtml(s.title)}</strong><br/><span style="opacity:0.78;">${escapeHtml(formatTimeRange(s.startMin, s.endMin))} · ${escapeHtml(s.ageLabel)}${s.dropIn ? '' : ' · Free reg.'}</span></li>`
        )
        .join('');
      const moreHtml =
        venueSessions.length > 5
          ? `<div style="font-size:11px;margin-top:4px;opacity:0.75;">+ ${venueSessions.length - 5} more sessions</div>`
          : '';

      const popupHtml = `
        <div style="min-width:210px;max-width:260px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${bg};">
            ${isLibrary ? 'Toronto Public Library' : 'Community Centre'}${distLabel ? ` · ${escapeHtml(distLabel)}` : ''}
          </div>
          <a href="#" data-venue-slug="${escapeHtml(venue.slug)}" style="display:block;margin-top:2px;font-size:14px;font-weight:800;text-decoration:none;color:inherit;">
            ${escapeHtml(venue.name)}
          </a>
          ${venue.address ? `<div style="font-size:11px;opacity:0.75;margin-top:2px;">${escapeHtml(venue.address)}</div>` : ''}
          ${
            previewList
              ? `<ul style="list-style:none;padding:6px 0 2px;margin:6px 0 0;border-top:1px solid rgba(148,163,184,0.28);">${previewList}</ul>${moreHtml}`
              : ''
          }
          <div style="display:flex;gap:10px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.28);font-size:12px;font-weight:700;">
            <a href="#" data-venue-slug="${escapeHtml(venue.slug)}" style="color:${bg};text-decoration:none;">View venue &rarr;</a>
            <a href="${escapeHtml(googleMapsDirectionsUrl(venue))}" target="_blank" rel="noreferrer" style="color:#475569;text-decoration:none;">Directions</a>
          </div>
        </div>
      `;

      const marker = L.marker([venue.lat, venue.lng], { icon }).bindPopup(popupHtml);
      marker.addTo(group);
      bounds.extend([venue.lat, venue.lng]);
    }

    if (bounds.isValid() && (mappableVenues.length > 0 || userLocation)) {
      if (userLocation && mappableVenues.length > 8) {
        // Center near the user + closest venues so the map is immediately useful
        const nearest = [...mappableVenues]
          .sort(
            (a, b) =>
              (getVenueDistanceKm(a, userLocation) ?? 999) -
              (getVenueDistanceKm(b, userLocation) ?? 999)
          )
          .slice(0, 12);
        const nearBounds = L.latLngBounds([[userLocation.lat, userLocation.lng]]);
        for (const v of nearest) {
          if (v.lat !== null && v.lng !== null) nearBounds.extend([v.lat, v.lng]);
        }
        map.fitBounds(nearBounds, { padding: [40, 40], maxZoom: 14 });
      } else {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
    } else {
      map.setView(TORONTO_CENTER, 11);
    }
  }, [mappableVenues, sessionsByVenue, userLocation]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-2.5 text-xs dark:border-slate-800">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          Showing {mappableVenues.length} {mappableVenues.length === 1 ? 'location' : 'locations'} on map
        </span>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
            Community Centre
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Library Branch
          </span>
          {userLocation && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              You
            </span>
          )}
        </div>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
