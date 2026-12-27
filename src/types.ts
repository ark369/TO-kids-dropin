export type SourceType = 'pfr' | 'tpl';
export type SourceFilter = 'all' | SourceType;
export type Category = 'Swim' | 'Skate' | 'Sports' | 'Play & Arts' | 'Library';
export type TimeSlot = 'morning' | 'afternoon' | 'evening';
export type AgePreset = 'all' | '0-3' | '3-5' | '6-12' | 'family';
export type SortMode = 'time' | 'distance';

export interface DataMeta {
  generatedAt: string;
  startDate: string;
  endDate: string;
  pfrLastRefreshed: string | null;
  tplLastRefreshed: string | null;
  counts: {
    totalSessions: number;
    pfrSessions: number;
    tplSessions: number;
    tplDropInSessions: number;
    venues: number;
    pfrVenues: number;
    tplVenues: number;
    programs: number;
  };
}

export interface Venue {
  id: string;
  slug: string;
  source: SourceType;
  name: string;
  shortName?: string;
  address: string;
  postalCode: string;
  district: string;
  neighbourhood: string;
  lat: number | null;
  lng: number | null;
  phone: string;
  officialUrl: string;
  accessibility?: string;
  kidsStop?: boolean;
  parking?: string;
}

export interface ProgramSummary {
  slug: string;
  title: string;
  emoji: string;
  category: Category;
  sources: SourceType[];
  totalSessions: number;
  dropInSessions: number;
}

export interface Session {
  id: string;
  programSlug: string;
  title: string;
  category: Category;
  source: SourceType;
  venueId: string;
  date: string; // YYYY-MM-DD
  startMin: number; // minutes since midnight
  endMin: number;
  ageMin: number;
  ageMax: number | null;
  ageLabel: string;
  dropIn: boolean;
  registrationFull: boolean;
  language?: string;
  eventUrl?: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
  kind: 'gps' | 'postal';
  postalPrefix?: string;
}
