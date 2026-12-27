#!/usr/bin/env node
/**
 * Fetches live City of Toronto Open Data for:
 *  1. Parks & Recreation Drop-In schedules + Locations + Facility Coordinates
 *  2. Toronto Public Library Branch Programs & Events + Branch Locations
 *
 * Curates kids (0–12) + family-friendly All-Ages sessions for a rolling 28-day window
 * and emits compact static JSON files in public/data/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  curatePfrSession,
  curateTplEvent,
  normalizeDistrict,
  parseIsoLocalTimeMinutes,
  slugify,
} from './curation.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/data');
const CKAN_BASE = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action';

const WINDOW_DAYS = 28;

function getTorontoTodayIso() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TO-kids-dropin/1.0 (+https://github.com/ark369/TO-kids-dropin)' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

async function getPackage(id) {
  const data = await fetchJson(`${CKAN_BASE}/package_show?id=${encodeURIComponent(id)}`);
  if (!data?.success) throw new Error(`CKAN package_show failed for ${id}`);
  return data.result;
}

function findResourceUrl(pkg, predicate, label) {
  const match = pkg.resources.find(predicate);
  if (!match) {
    throw new Error(`Could not find resource "${label}" in package "${pkg.name}"`);
  }
  return match.url;
}

function cleanStr(val) {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  return s.toLowerCase() === 'none' || s.toLowerCase() === 'null' ? '' : s;
}

function buildPfrAddress(loc) {
  const parts = [
    cleanStr(loc['Street No']),
    cleanStr(loc['Street No Suffix']),
    cleanStr(loc['Street Name']),
    cleanStr(loc['Street Type']),
    cleanStr(loc['Street Direction']),
  ].filter(Boolean);
  const street = parts.join(' ');
  const postal = cleanStr(loc['Postal Code']);
  if (!street) return postal ? `Toronto, ON ${postal}` : '';
  return postal ? `${street}, Toronto, ON ${postal}` : `${street}, Toronto, ON`;
}

function extractPointCoords(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  if (geometry.type === 'Point') {
    const [lng, lat] = geometry.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  if (geometry.type === 'MultiPoint' && Array.isArray(geometry.coordinates[0])) {
    const [lng, lat] = geometry.coordinates[0];
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  return null;
}

function normalizeBranchKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\bbranch\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

// Fallback coordinates for active PFR venues absent from the Parks & Rec Facilities GeoJSON
const PFR_FALLBACK_COORDS = {
  'pfr-1220': { lat: 43.7024, lng: -79.3886 }, // Hodgson Public School, 276 Davisville Ave
  'pfr-251': { lat: 43.7294, lng: -79.4063 },  // Otter Creek Centre, 140 Cheritan Ave
  'pfr-355': { lat: 43.7196, lng: -79.5666 },  // Rivercrest Junior Public School, 30 Harefield Dr
  'pfr-345': { lat: 43.6673, lng: -79.3612 },  // Riverdale Farm, 201 Winchester St
};

// Newly opened / renamed TPL branches not yet reflected in the annual branch GeoJSON
const TPL_EXTRA_BRANCHES = {
  ethennonnhawahstihnen: {
    id: 'tpl-eth',
    slug: 'tpl-ethennonnhawahstihnen',
    source: 'tpl',
    name: "Ethennonnhawahstihnen' Library",
    shortName: "Ethennonnhawahstihnen'",
    address: '100 Ethennonnhawahstihnen Lane, North York, ON M2K 0E2',
    postalCode: 'M2K 0E2',
    district: 'North York',
    neighbourhood: 'Bayview Village',
    lat: 43.7676,
    lng: -79.3733,
    phone: '416-395-5460',
    officialUrl: 'https://www.tpl.ca/locations/ethennonnhawahstihnen/',
    kidsStop: true,
    parking: '',
  },
  junctiontriangle: {
    id: 'tpl-jt',
    slug: 'tpl-junction-triangle',
    source: 'tpl',
    name: 'Junction Triangle Library',
    shortName: 'Junction Triangle',
    address: '299 Campbell Ave, Toronto, ON M6P 3V7',
    postalCode: 'M6P 3V7',
    district: 'Toronto',
    neighbourhood: 'Junction Triangle',
    lat: 43.6661,
    lng: -79.4487,
    phone: '416-393-7677',
    officialUrl: 'https://www.tpl.ca/locations/junction-triangle/',
    kidsStop: false,
    parking: '',
  },
  danielghill: {
    id: 'tpl-dgh',
    slug: 'tpl-daniel-g-hill',
    source: 'tpl',
    name: 'Daniel G. Hill Library',
    shortName: 'Daniel G. Hill',
    address: '2001 Eglinton Ave W, York, ON M6E 2K1',
    postalCode: 'M6E 2K1',
    district: 'York',
    neighbourhood: 'Briar Hill-Belgravia',
    lat: 43.6956,
    lng: -79.4547,
    phone: '416-394-1010',
    officialUrl: 'https://www.tpl.ca/locations/daniel-g-hill/',
    kidsStop: false,
    parking: '',
  },
};

async function main() {
  const startDate = getTorontoTodayIso();
  const endDate = addDaysIso(startDate, WINDOW_DAYS - 1);
  console.log(`Fetching Toronto Open Data for window ${startDate} .. ${endDate}`);

  // 1. Fetch package metadata in parallel
  const [pfrPkg, pfrFacPkg, tplEventsPkg, tplBranchPkg] = await Promise.all([
    getPackage('registered-programs-and-drop-in-courses-offering'),
    getPackage('parks-and-recreation-facilities'),
    getPackage('library-branch-programs-and-events-feed'),
    getPackage('library-branch-general-information'),
  ]);

  const pfrDropInUrl = findResourceUrl(
    pfrPkg,
    (r) => r.format?.toUpperCase() === 'JSON' && r.name?.toLowerCase().includes('drop-in'),
    'Drop-in.json'
  );
  const pfrLocationsUrl = findResourceUrl(
    pfrPkg,
    (r) => r.format?.toUpperCase() === 'JSON' && r.name?.toLowerCase().includes('location'),
    'Locations.json'
  );
  const pfrGeoUrl = findResourceUrl(
    pfrFacPkg,
    (r) => r.format?.toUpperCase() === 'GEOJSON' && r.name?.includes('4326'),
    'Parks and Recreation Facilities - 4326.geojson'
  );
  const tplEventsUrl = findResourceUrl(
    tplEventsPkg,
    (r) => r.format?.toUpperCase() === 'JSON',
    'tpl-events-feed.json'
  );
  const tplBranchesUrl = findResourceUrl(
    tplBranchPkg,
    (r) => r.format?.toUpperCase() === 'GEOJSON' && r.name?.includes('4326'),
    'tpl-branch-general-information - 4326.geojson'
  );

  // 2. Download all 5 resources in parallel
  console.log('Downloading datasets...');
  const [pfrDropInRows, pfrLocations, pfrGeo, tplEvents, tplBranchesGeo] = await Promise.all([
    fetchJson(pfrDropInUrl),
    fetchJson(pfrLocationsUrl),
    fetchJson(pfrGeoUrl),
    fetchJson(tplEventsUrl),
    fetchJson(tplBranchesUrl),
  ]);

  console.log(
    `Loaded raw rows: PFR Drop-in=${pfrDropInRows.length}, PFR Locations=${pfrLocations.length}, PFR Geo=${pfrGeo.features?.length ?? 0}, TPL Events=${tplEvents.length}, TPL Branches=${tplBranchesGeo.features?.length ?? 0}`
  );

  // 3. Index Parks & Rec facility coordinates & metadata by LOCATIONID
  const pfrGeoById = new Map();
  for (const feat of pfrGeo.features || []) {
    const props = feat.properties || {};
    const locId = props.LOCATIONID ?? props.LocationID;
    if (locId === null || locId === undefined) continue;
    const coords = extractPointCoords(feat.geometry);
    pfrGeoById.set(String(locId), {
      coords,
      address: cleanStr(props.ADDRESS),
      phone: cleanStr(props.PHONE),
      url: cleanStr(props.URL),
      amenities: cleanStr(props.AMENITIES),
    });
  }

  // Index PFR Locations by Location ID
  const pfrLocById = new Map();
  for (const loc of pfrLocations) {
    const id = String(loc['Location ID']);
    pfrLocById.set(id, loc);
  }

  // 4. Index TPL Branches by normalized name
  const tplBranchByKey = new Map();
  for (const feat of tplBranchesGeo.features || []) {
    const p = feat.properties || {};
    if (Number(p.PhysicalBranch) === 0) continue;
    const name = cleanStr(p.BranchName);
    if (!name) continue;
    const coords =
      extractPointCoords(feat.geometry) ||
      (Number.isFinite(Number(p.Lat)) && Number.isFinite(Number(p.Long))
        ? { lat: Number(p.Lat), lng: Number(p.Long) }
        : null);
    const postalCode = cleanStr(p.PostalCode);
    const branchObj = {
      id: `tpl-${cleanStr(p.BranchCode).toLowerCase() || slugify(name)}`,
      slug: `tpl-${slugify(name)}`,
      source: 'tpl',
      name: /\blibrary\b/i.test(name) ? name : `${name} Library`,
      shortName: name,
      address: cleanStr(p.Address),
      postalCode,
      district: normalizeDistrict('', cleanStr(p.WardName), postalCode),
      neighbourhood: cleanStr(p.NBHDName) || cleanStr(p.WardName) || 'Toronto',
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      phone: cleanStr(p.Telephone),
      officialUrl: cleanStr(p.Website) || 'https://www.tpl.ca/hours-locations/',
      kidsStop: Number(p.KidsStop) === 1,
      parking: cleanStr(p.PublicParking),
    };
    tplBranchByKey.set(normalizeBranchKey(name), branchObj);
  }
  for (const [key, branch] of Object.entries(TPL_EXTRA_BRANCHES)) {
    if (!tplBranchByKey.has(key)) {
      tplBranchByKey.set(key, branch);
    }
  }

  // 5. Curate sessions & collect active venues + programs
  const venuesMap = new Map();
  const programsMap = new Map();
  const sessions = [];
  const seenKeys = new Set();

  function ensurePfrVenue(locIdRaw) {
    const locId = String(locIdRaw);
    const venueId = `pfr-${locId}`;
    if (venuesMap.has(venueId)) return venuesMap.get(venueId);

    const loc = pfrLocById.get(locId);
    if (!loc) return null;

    const parentId = cleanStr(loc['Parent Location ID']);
    const geo = pfrGeoById.get(locId) || (parentId ? pfrGeoById.get(parentId) : null);
    const fallbackCoords = PFR_FALLBACK_COORDS[venueId] || null;
    const name = cleanStr(loc['Location Name']);
    if (!name) return null;

    const postalCode = cleanStr(loc['Postal Code']);
    const rawAddress = buildPfrAddress(loc) || (geo?.address ? `${geo.address}, Toronto, ON` : '');
    const district = normalizeDistrict(cleanStr(loc['District']), '', postalCode);
    const intersection = cleanStr(loc['Intersection']);
    const venue = {
      id: venueId,
      slug: `${slugify(name)}-${locId}`,
      source: 'pfr',
      name,
      address: rawAddress,
      postalCode,
      district,
      neighbourhood: intersection || district,
      lat: geo?.coords?.lat ?? fallbackCoords?.lat ?? null,
      lng: geo?.coords?.lng ?? fallbackCoords?.lng ?? null,
      phone: geo?.phone || '',
      officialUrl:
        geo?.url ||
        `https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/parks-and-recreation-facilities/location/?id=${locId}`,
      accessibility: cleanStr(loc['Accessibility']),
    };
    venuesMap.set(venueId, venue);
    return venue;
  }

  function recordProgram(info, source, dropIn) {
    let prog = programsMap.get(info.programSlug);
    if (!prog) {
      prog = {
        slug: info.programSlug,
        title: info.programTitle,
        emoji: info.emoji,
        category: info.category,
        sources: new Set(),
        totalSessions: 0,
        dropInSessions: 0,
      };
      programsMap.set(info.programSlug, prog);
    }
    prog.sources.add(source);
    prog.totalSessions += 1;
    if (dropIn) prog.dropInSessions += 1;
  }

  // 5a. Process Parks & Rec Drop-in sessions
  let pfrCuratedCount = 0;
  for (const row of pfrDropInRows) {
    const date = cleanStr(row['First Date']).slice(0, 10);
    if (!date || date < startDate || date > endDate) continue;

    const curated = curatePfrSession(row);
    if (!curated) continue;

    const venue = ensurePfrVenue(row['Location ID']);
    if (!venue) continue;

    const startH = Number(row['Start Hour']);
    const startM = Number(row['Start Minute'] || 0);
    const endH = Number(row['End Hour']);
    const endM = Number(row['End Min'] || 0);
    if (!Number.isFinite(startH) || !Number.isFinite(endH)) continue;

    const startMin = startH * 60 + startM;
    const endMin = endH * 60 + endM;
    const title = cleanStr(row['Course Title']);

    const dedupeKey = `pfr|${venue.id}|${date}|${startMin}|${endMin}|${title}|${curated.ageLabel}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    sessions.push({
      id: `pfr-${row._id ?? pfrCuratedCount}`,
      programSlug: curated.programSlug,
      title,
      category: curated.category,
      source: 'pfr',
      venueId: venue.id,
      date,
      startMin,
      endMin,
      ageMin: curated.ageMin,
      ageMax: curated.ageMax,
      ageLabel: curated.ageLabel,
      dropIn: true,
      registrationFull: false,
    });
    recordProgram(curated, 'pfr', true);
    pfrCuratedCount++;
  }

  // 5b. Process Toronto Public Library kids events
  let tplCuratedCount = 0;
  let tplMissingBranch = 0;
  for (const ev of tplEvents) {
    const date = cleanStr(ev.StartDateLocal).slice(0, 10);
    if (!date || date < startDate || date > endDate) continue;

    const rawLoc = cleanStr(ev.LocationName);
    if (!rawLoc || /\bclosed\b/i.test(rawLoc)) continue;

    const curated = curateTplEvent(ev);
    if (!curated) continue;

    const branchKey = normalizeBranchKey(rawLoc);
    const branch = tplBranchByKey.get(branchKey);
    if (!branch) {
      tplMissingBranch++;
      continue;
    }
    if (!venuesMap.has(branch.id)) {
      venuesMap.set(branch.id, branch);
    }

    const startMin = parseIsoLocalTimeMinutes(ev.StartTime);
    const endMin = parseIsoLocalTimeMinutes(ev.EndTime) ?? (startMin !== null ? startMin + 60 : null);
    if (startMin === null || endMin === null) continue;

    const title = cleanStr(ev.Title);
    const dedupeKey = `tpl|${branch.id}|${date}|${startMin}|${endMin}|${title}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const lang = cleanStr(ev.Languages);
    const eventId = cleanStr(ev.EventID);

    sessions.push({
      id: `tpl-${eventId || tplCuratedCount}`,
      programSlug: curated.programSlug,
      title,
      category: curated.category,
      source: 'tpl',
      venueId: branch.id,
      date,
      startMin,
      endMin,
      ageMin: curated.ageMin,
      ageMax: curated.ageMax,
      ageLabel: curated.ageLabel,
      dropIn: curated.dropIn,
      registrationFull: curated.registrationFull,
      ...(lang && lang !== 'English' ? { language: lang } : {}),
      ...(eventId ? { eventUrl: `https://tpl.bibliocommons.com/events/${eventId}` } : {}),
    });
    recordProgram(curated, 'tpl', curated.dropIn);
    tplCuratedCount++;
  }

  // Sort everything deterministically
  sessions.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startMin - b.startMin ||
      a.title.localeCompare(b.title)
  );

  const venues = [...venuesMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  const programs = [...programsMap.values()]
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      emoji: p.emoji,
      category: p.category,
      sources: [...p.sources].sort(),
      totalSessions: p.totalSessions,
      dropInSessions: p.dropInSessions,
    }))
    .sort((a, b) => b.totalSessions - a.totalSessions || a.title.localeCompare(b.title));

  const missingCoordsCount = venues.filter((v) => v.lat === null || v.lng === null).length;

  const meta = {
    generatedAt: new Date().toISOString(),
    startDate,
    endDate,
    pfrLastRefreshed: pfrPkg.last_refreshed || null,
    tplLastRefreshed: tplEventsPkg.last_refreshed || null,
    counts: {
      totalSessions: sessions.length,
      pfrSessions: pfrCuratedCount,
      tplSessions: tplCuratedCount,
      tplDropInSessions: sessions.filter((s) => s.source === 'tpl' && s.dropIn).length,
      venues: venues.length,
      pfrVenues: venues.filter((v) => v.source === 'pfr').length,
      tplVenues: venues.filter((v) => v.source === 'tpl').length,
      programs: programs.length,
    },
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2)),
    fs.writeFile(path.join(OUT_DIR, 'venues.json'), JSON.stringify(venues)),
    fs.writeFile(path.join(OUT_DIR, 'programs.json'), JSON.stringify(programs)),
    fs.writeFile(path.join(OUT_DIR, 'sessions.json'), JSON.stringify(sessions)),
  ]);

  console.log('Done! Generated public/data/*.json:');
  console.log(JSON.stringify(meta.counts, null, 2));
  console.log(`Venues missing coords: ${missingCoordsCount}/${venues.length} | Unmatched TPL events: ${tplMissingBranch}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
