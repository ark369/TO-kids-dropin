import type { UserLocation, Venue } from '../types';

const EARTH_RADIUS_KM = 6371;

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function getVenueDistanceKm(venue: Venue | undefined, userLocation: UserLocation | null): number | null {
  if (!venue || !userLocation || venue.lat === null || venue.lng === null) return null;
  return distanceKm(userLocation.lat, userLocation.lng, venue.lat, venue.lng);
}

export function formatDistance(km: number | null): string | null {
  if (km === null || !Number.isFinite(km)) return null;
  if (km < 1) {
    return `${Math.max(100, Math.round((km * 1000) / 50) * 50)} m`;
  }
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function googleMapsDirectionsUrl(venue: Venue): string {
  const query = venue.address ? `${venue.name}, ${venue.address}` : `${venue.name}, Toronto, ON`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
