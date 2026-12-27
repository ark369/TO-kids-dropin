import type { AgePreset, Category, Session, SourceFilter, TimeSlot, Venue } from '../types';

export const CATEGORIES: Category[] = ['Swim', 'Skate', 'Sports', 'Play & Arts', 'Library'];

export const DISTRICTS = ['Toronto', 'East York', 'North York', 'Scarborough', 'Etobicoke', 'York'] as const;

export const CATEGORY_META: Record<
  Category,
  { emoji: string; description: string; dotClass: string; badgeClass: string }
> = {
  Swim: {
    emoji: '🏊',
    description: 'Leisure swim, family swim & preschool splash',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  Skate: {
    emoji: '⛸️',
    description: 'Leisure skate, kids shinny & family ice time',
    dotClass: 'bg-indigo-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  Sports: {
    emoji: '🏀',
    description: 'Open gym, basketball, badminton & multi-sport',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  'Play & Arts': {
    emoji: '🛝',
    description: 'Indoor playgrounds, early years play, games & crafts',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  Library: {
    emoji: '📚',
    description: 'Storytimes, STEM clubs, LEGO & creative workshops',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
};

export function getTimeSlot(startMin: number): TimeSlot {
  if (startMin < 12 * 60) return 'morning';
  if (startMin < 17 * 60) return 'afternoon';
  return 'evening';
}

export function formatMinutes(totalMin: number): string {
  const h24 = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatTimeRange(startMin: number, endMin: number): string {
  return `${formatMinutes(startMin)}–${formatMinutes(endMin)}`;
}

export function getTorontoNow(): { todayIso: string; nowMinutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number.parseInt(map.hour, 10) % 24;
  const minute = Number.parseInt(map.minute, 10);
  return {
    todayIso: `${map.year}-${map.month}-${map.day}`,
    nowMinutes: hour * 60 + minute,
  };
}

export function buildDateWindow(startIso: string, endIso: string): string[] {
  const dates: string[] = [];
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  while (cur <= end && dates.length < 40) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export function formatDateHeading(isoDate: string, todayIso: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(dt);

  const tomorrowIso = offsetIsoDate(todayIso, 1);
  if (isoDate === todayIso) return `Today · ${formatted}`;
  if (isoDate === tomorrowIso) return `Tomorrow · ${formatted}`;
  return formatted;
}

export function formatDateChip(isoDate: string, todayIso: string): { top: string; bottom: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', weekday: 'short' }).format(dt);
  const monthDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(dt);
  const tomorrowIso = offsetIsoDate(todayIso, 1);
  const top = isoDate === todayIso ? 'Today' : isoDate === tomorrowIso ? 'Tmrw' : weekday;
  return { top, bottom: monthDay };
}

export function formatShortRange(startIso: string, endIso: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
    }).format(new Date(Date.UTC(y, m - 1, d)));
  };
  return `${fmt(startIso)} – ${fmt(endIso)}`;
}

export function offsetIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Checks whether a session matches the user's selected exact kid ages and/or age preset.
 * - If exact `kidAges` are provided, a session matches when ANY selected child age fits inside [ageMin, ageMax].
 * - Otherwise, `agePreset` applies:
 *   - '0-3': overlaps ages 0..3
 *   - '3-5': overlaps ages 3..5
 *   - '6-12': overlaps ages 6..12
 *   - 'family': all-ages (ageMax === null) OR explicitly family/caregiver titled
 */
export function matchesAgeFilter(
  session: Pick<Session, 'ageMin' | 'ageMax' | 'title'>,
  kidAges: number[],
  agePreset: AgePreset
): boolean {
  const min = session.ageMin ?? 0;
  const max = session.ageMax ?? 120;

  if (kidAges.length > 0) {
    return kidAges.some((age) => age >= min && age <= max);
  }

  switch (agePreset) {
    case 'all':
      return true;
    case '0-3':
      return min <= 3 && max >= 0;
    case '3-5':
      return min <= 5 && max >= 3;
    case '6-12':
      return min <= 12 && max >= 6;
    case 'family':
      return session.ageMax === null || /\b(family|caregiver|parent|all ages)\b/i.test(session.title);
  }
}

export function toggleCategorySelection(selected: Category[], category: Category): Category[] {
  const next = selected.includes(category)
    ? selected.filter((c) => c !== category)
    : CATEGORIES.filter((c) => c === category || selected.includes(c));
  // If every category is selected individually, normalize back to empty (= All)
  return next.length === CATEGORIES.length ? [] : next;
}

export function parseCategoriesParam(raw: string | null): Category[] {
  if (!raw) return [];
  const wanted = new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const matched = CATEGORIES.filter((c) => wanted.has(c.toLowerCase()));
  return matched.length === CATEGORIES.length ? [] : matched;
}

export function serializeCategoriesParam(categories: Category[]): string | null {
  if (categories.length === 0 || categories.length === CATEGORIES.length) return null;
  return CATEGORIES.filter((c) => categories.includes(c)).join(',');
}

export interface SessionFilterOptions {
  sourceFilter: SourceFilter;
  dropInOnly: boolean;
  kidAges: number[];
  agePreset: AgePreset;
  categories?: Category[];
  programSlug?: string | 'all';
  date?: string;
  timeSlot?: TimeSlot | 'all';
  district?: string | 'all';
  venueId?: string | 'all';
  favouritesOnly?: boolean;
  favouriteVenues?: Set<string>;
  search?: string;
  showPast?: boolean;
  todayIso?: string;
  nowMinutes?: number;
}

export function filterSessions(
  sessions: Session[],
  venueById: Map<string, Venue>,
  opts: SessionFilterOptions
): Session[] {
  const q = (opts.search || '').trim().toLowerCase();

  return sessions.filter((s) => {
    if (opts.sourceFilter !== 'all' && s.source !== opts.sourceFilter) return false;
    if (opts.dropInOnly && !s.dropIn) return false;
    if (opts.categories && opts.categories.length > 0 && !opts.categories.includes(s.category)) {
      return false;
    }
    if (opts.programSlug && opts.programSlug !== 'all' && s.programSlug !== opts.programSlug) return false;
    if (opts.date && s.date !== opts.date) return false;
    if (opts.timeSlot && opts.timeSlot !== 'all' && getTimeSlot(s.startMin) !== opts.timeSlot) return false;
    if (!matchesAgeFilter(s, opts.kidAges, opts.agePreset)) return false;

    if (
      !opts.showPast &&
      opts.todayIso &&
      opts.nowMinutes !== undefined &&
      s.date === opts.todayIso &&
      s.endMin < opts.nowMinutes
    ) {
      return false;
    }

    if (opts.venueId && opts.venueId !== 'all' && s.venueId !== opts.venueId) return false;
    if (opts.favouritesOnly && opts.favouriteVenues && !opts.favouriteVenues.has(s.venueId)) return false;

    const venue = venueById.get(s.venueId);
    if (opts.district && opts.district !== 'all' && venue?.district !== opts.district) return false;

    if (q) {
      const hay = `${s.title} ${s.category} ${s.ageLabel} ${venue?.name ?? ''} ${venue?.neighbourhood ?? ''} ${venue?.district ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}
