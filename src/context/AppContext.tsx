import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AgePreset,
  DataMeta,
  ProgramSummary,
  Session,
  SourceFilter,
  UserLocation,
  Venue,
} from '../types';
import { getTorontoNow } from '../lib/filters';

interface AppContextValue {
  loading: boolean;
  error: string | null;
  meta: DataMeta | null;
  venues: Venue[];
  programs: ProgramSummary[];
  sessions: Session[];
  venueById: Map<string, Venue>;
  venueBySlug: Map<string, Venue>;
  programBySlug: Map<string, ProgramSummary>;
  todayIso: string;
  nowMinutes: number;

  // Persisted parent preferences
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  kidAges: number[];
  toggleKidAge: (age: number) => void;
  clearKidAges: () => void;
  agePreset: AgePreset;
  setAgePreset: (preset: AgePreset) => void;
  sourceFilter: SourceFilter;
  setSourceFilter: (src: SourceFilter) => void;
  dropInOnly: boolean;
  setDropInOnly: (v: boolean) => void;
  userLocation: UserLocation | null;
  setUserLocation: (loc: UserLocation | null) => void;
  favouriteVenues: Set<string>;
  toggleFavouriteVenue: (venueId: string) => void;
  recentPrograms: string[];
  recordProgramVisit: (slug: string) => void;
  clearRecentPrograms: () => void;
}

const STORAGE_KEYS = {
  theme: 'tokids:theme',
  kidAges: 'tokids:kidAges',
  agePreset: 'tokids:agePreset',
  sourceFilter: 'tokids:sourceFilter',
  dropInOnly: 'tokids:dropInOnly',
  userLocation: 'tokids:location',
  favourites: 'tokids:favourites',
  recents: 'tokids:recentPrograms',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<DataMeta | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [programs, setPrograms] = useState<ProgramSummary[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  const [{ todayIso, nowMinutes }] = useState(() => getTorontoNow());

  // Light-first default per user preference
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [kidAges, setKidAges] = useState<number[]>(() =>
    readJson<number[]>(STORAGE_KEYS.kidAges, []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 14)
  );
  const [agePreset, setAgePresetState] = useState<AgePreset>(() =>
    readJson<AgePreset>(STORAGE_KEYS.agePreset, 'all')
  );
  const [sourceFilter, setSourceFilterState] = useState<SourceFilter>(() =>
    readJson<SourceFilter>(STORAGE_KEYS.sourceFilter, 'all')
  );
  const [dropInOnly, setDropInOnlyState] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.dropInOnly, true)
  );
  const [userLocation, setUserLocationState] = useState<UserLocation | null>(() =>
    readJson<UserLocation | null>(STORAGE_KEYS.userLocation, null)
  );
  const [favList, setFavList] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.favourites, [])
  );
  const [recentPrograms, setRecentPrograms] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.recents, [])
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  // Fetch static JSON bundles once
  useEffect(() => {
    let cancelled = false;
    const base = import.meta.env.BASE_URL || '/';

    async function load() {
      try {
        const [metaRes, venuesRes, programsRes, sessionsRes] = await Promise.all([
          fetch(`${base}data/meta.json`),
          fetch(`${base}data/venues.json`),
          fetch(`${base}data/programs.json`),
          fetch(`${base}data/sessions.json`),
        ]);
        if (!metaRes.ok || !venuesRes.ok || !programsRes.ok || !sessionsRes.ok) {
          throw new Error('Could not load schedule data files.');
        }
        const [metaJson, venuesJson, programsJson, sessionsJson] = await Promise.all([
          metaRes.json() as Promise<DataMeta>,
          venuesRes.json() as Promise<Venue[]>,
          programsRes.json() as Promise<ProgramSummary[]>,
          sessionsRes.json() as Promise<Session[]>,
        ]);
        if (cancelled) return;
        setMeta(metaJson);
        setVenues(venuesJson);
        setPrograms(programsJson);
        setSessions(sessionsJson);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleKidAge = useCallback((age: number) => {
    setKidAges((prev) => {
      const next = prev.includes(age) ? prev.filter((a) => a !== age) : [...prev, age].sort((a, b) => a - b);
      localStorage.setItem(STORAGE_KEYS.kidAges, JSON.stringify(next));
      return next;
    });
    setAgePresetState('all');
    localStorage.setItem(STORAGE_KEYS.agePreset, JSON.stringify('all'));
  }, []);

  const clearKidAges = useCallback(() => {
    setKidAges([]);
    localStorage.setItem(STORAGE_KEYS.kidAges, JSON.stringify([]));
  }, []);

  const setAgePreset = useCallback((preset: AgePreset) => {
    setAgePresetState(preset);
    localStorage.setItem(STORAGE_KEYS.agePreset, JSON.stringify(preset));
    setKidAges([]);
    localStorage.setItem(STORAGE_KEYS.kidAges, JSON.stringify([]));
  }, []);

  const setSourceFilter = useCallback((src: SourceFilter) => {
    setSourceFilterState(src);
    localStorage.setItem(STORAGE_KEYS.sourceFilter, JSON.stringify(src));
  }, []);

  const setDropInOnly = useCallback((v: boolean) => {
    setDropInOnlyState(v);
    localStorage.setItem(STORAGE_KEYS.dropInOnly, JSON.stringify(v));
  }, []);

  const setUserLocation = useCallback((loc: UserLocation | null) => {
    setUserLocationState(loc);
    localStorage.setItem(STORAGE_KEYS.userLocation, JSON.stringify(loc));
  }, []);

  const toggleFavouriteVenue = useCallback((venueId: string) => {
    setFavList((prev) => {
      const next = prev.includes(venueId) ? prev.filter((id) => id !== venueId) : [...prev, venueId];
      localStorage.setItem(STORAGE_KEYS.favourites, JSON.stringify(next));
      return next;
    });
  }, []);

  const recordProgramVisit = useCallback((slug: string) => {
    setRecentPrograms((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 8);
      localStorage.setItem(STORAGE_KEYS.recents, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentPrograms = useCallback(() => {
    setRecentPrograms([]);
    localStorage.setItem(STORAGE_KEYS.recents, JSON.stringify([]));
  }, []);

  const venueById = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);
  const venueBySlug = useMemo(() => new Map(venues.map((v) => [v.slug, v])), [venues]);
  const programBySlug = useMemo(() => new Map(programs.map((p) => [p.slug, p])), [programs]);
  const favouriteVenues = useMemo(() => new Set(favList), [favList]);

  const value = useMemo<AppContextValue>(
    () => ({
      loading,
      error,
      meta,
      venues,
      programs,
      sessions,
      venueById,
      venueBySlug,
      programBySlug,
      todayIso,
      nowMinutes,
      theme,
      toggleTheme,
      kidAges,
      toggleKidAge,
      clearKidAges,
      agePreset,
      setAgePreset,
      sourceFilter,
      setSourceFilter,
      dropInOnly,
      setDropInOnly,
      userLocation,
      setUserLocation,
      favouriteVenues,
      toggleFavouriteVenue,
      recentPrograms,
      recordProgramVisit,
      clearRecentPrograms,
    }),
    [
      loading,
      error,
      meta,
      venues,
      programs,
      sessions,
      venueById,
      venueBySlug,
      programBySlug,
      todayIso,
      nowMinutes,
      theme,
      toggleTheme,
      kidAges,
      toggleKidAge,
      clearKidAges,
      agePreset,
      setAgePreset,
      sourceFilter,
      setSourceFilter,
      dropInOnly,
      setDropInOnly,
      userLocation,
      setUserLocation,
      favouriteVenues,
      toggleFavouriteVenue,
      recentPrograms,
      recordProgramVisit,
      clearRecentPrograms,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
