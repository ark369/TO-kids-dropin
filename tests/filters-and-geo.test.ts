import { describe, expect, it } from 'vitest';
import { lookupTorontoPostalCode } from '../src/data/torontoFsa';
import { distanceKm, formatDistance } from '../src/lib/geo';
import {
  filterSessions,
  matchesAgeFilter,
  parseCategoriesParam,
  serializeCategoriesParam,
  toggleCategorySelection,
} from '../src/lib/filters';
import type { Session, Venue } from '../src/types';

describe('Toronto postal code FSA lookup & distance', () => {
  it('resolves valid Toronto postal codes with or without spaces/lowercase', () => {
    const m4c = lookupTorontoPostalCode('m4c 1a1');
    expect(m4c?.fsa).toBe('M4C');
    expect(m4c?.info.lat).toBeGreaterThan(43.6);
    expect(m4c?.info.lng).toBeLessThan(-79.2);

    expect(lookupTorontoPostalCode('M5V')?.fsa).toBe('M5V');
    expect(lookupTorontoPostalCode('K1A 0B1')).toBeNull(); // Ottawa, not Toronto
    expect(lookupTorontoPostalCode('invalid')).toBeNull();
  });

  it('computes accurate Haversine distances and formats cleanly', () => {
    // Union Station (43.6452, -79.3806) to High Park (43.6465, -79.4637) ~ 6.7 km
    const km = distanceKm(43.6452, -79.3806, 43.6465, -79.4637);
    expect(km).toBeGreaterThan(6.0);
    expect(km).toBeLessThan(7.5);

    expect(formatDistance(0.42)).toBe('400 m');
    expect(formatDistance(2.34)).toBe('2.3 km');
    expect(formatDistance(14.8)).toBe('15 km');
    expect(formatDistance(null)).toBeNull();
  });
});

describe('Exact kid age & session filtering', () => {
  const preschoolSession: Session = {
    id: '1',
    programSlug: 'preschool-swim',
    title: 'Leisure Swim: Preschool',
    category: 'Swim',
    source: 'pfr',
    venueId: 'pfr-1',
    date: '2026-12-27',
    startMin: 600,
    endMin: 690,
    ageMin: 0,
    ageMax: 5,
    ageLabel: '0–5 yrs',
    dropIn: true,
    registrationFull: false,
  };

  const schoolAgeTplReg: Session = {
    id: '2',
    programSlug: 'library-stem-coding',
    title: 'Robotics Workshop',
    category: 'Library',
    source: 'tpl',
    venueId: 'tpl-1',
    date: '2026-12-27',
    startMin: 840,
    endMin: 900,
    ageMin: 6,
    ageMax: 12,
    ageLabel: '6–12 yrs',
    dropIn: false,
    registrationFull: false,
  };

  const allAgesSkate: Session = {
    id: '3',
    programSlug: 'leisure-skate',
    title: 'Leisure Skate',
    category: 'Skate',
    source: 'pfr',
    venueId: 'pfr-1',
    date: '2026-12-27',
    startMin: 1080,
    endMin: 1170,
    ageMin: 0,
    ageMax: null,
    ageLabel: 'All ages',
    dropIn: true,
    registrationFull: false,
  };

  const venueById = new Map<string, Venue>([
    [
      'pfr-1',
      {
        id: 'pfr-1',
        slug: 'regent-park-1',
        source: 'pfr',
        name: 'Regent Park Community Centre',
        address: '402 Shuter St',
        postalCode: 'M5A 1X6',
        district: 'Toronto',
        neighbourhood: 'Regent Park',
        lat: 43.659,
        lng: -79.362,
        phone: '',
        officialUrl: '',
      },
    ],
    [
      'tpl-1',
      {
        id: 'tpl-1',
        slug: 'tpl-albion',
        source: 'tpl',
        name: 'Albion Library',
        address: '1515 Albion Rd',
        postalCode: 'M9V 1B2',
        district: 'Etobicoke',
        neighbourhood: 'Rexdale',
        lat: 43.74,
        lng: -79.584,
        phone: '',
        officialUrl: '',
      },
    ],
  ]);

  it('matches single and multiple exact kid ages accurately', () => {
    expect(matchesAgeFilter(preschoolSession, [4], 'all')).toBe(true);
    expect(matchesAgeFilter(preschoolSession, [8], 'all')).toBe(false);
    expect(matchesAgeFilter(preschoolSession, [4, 8], 'all')).toBe(true);
    expect(matchesAgeFilter(schoolAgeTplReg, [4, 8], 'all')).toBe(true);
    expect(matchesAgeFilter(allAgesSkate, [4], 'all')).toBe(true);
  });

  it('applies presets, source filter, drop-in only toggle, and favourites filter', () => {
    const all = [preschoolSession, schoolAgeTplReg, allAgesSkate];

    const dropIns = filterSessions(all, venueById, {
      sourceFilter: 'all',
      dropInOnly: true,
      kidAges: [],
      agePreset: 'all',
    });
    expect(dropIns.map((s) => s.id)).toEqual(['1', '3']);

    const tplAll = filterSessions(all, venueById, {
      sourceFilter: 'tpl',
      dropInOnly: false,
      kidAges: [9],
      agePreset: 'all',
    });
    expect(tplAll.map((s) => s.id)).toEqual(['2']);

    const favs = filterSessions(all, venueById, {
      sourceFilter: 'all',
      dropInOnly: false,
      kidAges: [],
      agePreset: 'all',
      favouritesOnly: true,
      favouriteVenues: new Set(['tpl-1']),
    });
    expect(favs.map((s) => s.id)).toEqual(['2']);

    const swimAndLibrary = filterSessions(all, venueById, {
      sourceFilter: 'all',
      dropInOnly: false,
      kidAges: [],
      agePreset: 'all',
      categories: ['Swim', 'Library'],
    });
    expect(swimAndLibrary.map((s) => s.id)).toEqual(['1', '2']);

    const allCats = filterSessions(all, venueById, {
      sourceFilter: 'all',
      dropInOnly: false,
      kidAges: [],
      agePreset: 'all',
      categories: [],
    });
    expect(allCats.map((s) => s.id)).toEqual(['1', '2', '3']);
  });

  it('toggles, normalizes, and serializes multi-category selections cleanly', () => {
    let sel = toggleCategorySelection([], 'Library');
    expect(sel).toEqual(['Library']);

    sel = toggleCategorySelection(sel, 'Swim');
    expect(sel).toEqual(['Swim', 'Library']); // canonical CATEGORIES order
    expect(serializeCategoriesParam(sel)).toBe('Swim,Library');
    expect(parseCategoriesParam('library, swim')).toEqual(['Swim', 'Library']);

    // Selecting all 5 individually normalizes back to [] (= All)
    let allFive = toggleCategorySelection(sel, 'Skate');
    allFive = toggleCategorySelection(allFive, 'Sports');
    allFive = toggleCategorySelection(allFive, 'Play & Arts');
    expect(allFive).toEqual([]);
    expect(serializeCategoriesParam([])).toBeNull();
    expect(parseCategoriesParam('Swim,Skate,Sports,Play & Arts,Library')).toEqual([]);
  });
});

