/**
 * Pure curation, categorization, and normalization logic for City of Toronto
 * Parks & Recreation (PFR) drop-ins and Toronto Public Library (TPL) kids events.
 */

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseAge(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s || s.toLowerCase() === 'none' || s.toLowerCase() === 'null') return null;
  const n = Number.parseInt(s, 10);
  if (Number.isNaN(n)) return null;
  // City of Toronto frequently encodes "no upper bound" as 98 or 99
  if (n >= 98) return null;
  return Math.max(0, n);
}

export function formatAgeRange(ageMin, ageMax) {
  const min = ageMin ?? 0;
  if (min === 0 && ageMax === null) return 'All ages';
  if (ageMax === null) return `${min}+ yrs`;
  if (min === ageMax) return `Age ${min}`;
  return `${min}–${ageMax} yrs`;
}

const PFR_ADULT_EXCLUDE_PATTERNS = [
  /\blane swim\b/i,
  /\baquafit\b/i,
  /\baquatic fitness\b/i,
  /\bweight\/?cardio\b/i,
  /\bweight room\b/i,
  /\bwalking\/?running track\b/i,
  /\bwalking track\b/i,
  /\bcardio\b/i,
  /\bhiit\b/i,
  /\bzumba\b/i,
  /\bpilates\b/i,
  /\byoga\b/i,
  /\btai chi\b/i,
  /\bqigong\b/i,
  /\bgentle fit\b/i,
  /\bosteo fit\b/i,
  /\bfunctional fit\b/i,
  /\bcycle fit\b/i,
  /\bwalk fit\b/i,
  /\bstep\b/i,
  /\bstrength\b/i,
  /\bmobility\b/i,
  /\bmeditation\b/i,
  /\bopen fitness\b/i,
  /\bpedal and strength\b/i,
  /\bfit flow\b/i,
  /\bolder adult\b/i,
  /\bseniors?\b/i,
  /\bcommunity dinner\b/i,
  /\bsquash\b/i,
];

const PFR_KIDS_KEYWORDS = /\b(child|children|kid|kids|preschool|early years|caregiver|family|tot|tots|toddler|baby|babies|indoor playground|tween|youth|girls|boys)\b/i;

const PFR_FAMILY_ALL_AGES_ALLOW = [
  /\bleisure swim\b/i,
  /\bleisure skate\b/i,
  /\bshinny\b/i,
  /\bopen gym\b/i,
  /\bmulti-?sport\b/i,
  /\bbasketball\b/i,
  /\bbadminton\b/i,
  /\btable tennis\b/i,
  /\bpickleball\b/i,
  /\bvolleyball\b/i,
  /\bsoccer\b/i,
  /\bball hockey\b/i,
  /\bfloor hockey\b/i,
  /\brock wall\b/i,
  /\bfigure skating\b/i,
  /\bice breakdancing\b/i,
  /\bgames\b/i,
  /\bcomputer lab\b/i,
  /\bindoor playground\b/i,
  /\bplay\b/i,
  /\barts?\b/i,
  /\bcrafts?\b/i,
  /\bdance\b/i,
  /\bmusic\b/i,
  /\bclub:/i,
  /\btween zone\b/i,
  /\byouth zone\b/i,
  /\bopen space\b/i,
  /\bspecial events?\b/i,
];

/**
 * Determines whether a City of Toronto Parks & Rec drop-in row qualifies
 * under "Kids (0–12) + family-friendly All-Ages" smart curation.
 */
export function curatePfrSession(row) {
  const title = String(row['Course Title'] || '').trim();
  const section = String(row['Section'] || '').trim();
  if (!title) return null;

  const ageMin = parseAge(row['Age Min']) ?? 0;
  const ageMax = parseAge(row['Age Max']);

  // Must allow at least one child aged 0–12
  if (ageMin > 12) return null;

  const combined = `${title} ${section}`;
  const isExplicitlyKids = PFR_KIDS_KEYWORDS.test(title) || /\b(early years|eys)\b/i.test(section);

  // Exclude adult-only labels unless explicitly caregiver/family/kids
  if (/\badult\b/i.test(title) && !isExplicitlyKids) return null;

  // Exclude adult-skewed fitness / lane swim / weight room programs unless kids-designated
  if (!isExplicitlyKids) {
    if (PFR_ADULT_EXCLUDE_PATTERNS.some((re) => re.test(title))) return null;
    if (/fitnessto|aquatic fitness/i.test(section)) return null;
  }

  // Decide inclusion:
  // 1. Explicitly capped at kids/tweens (Age Max <= 14)
  // 2. Explicitly kids/family/early-years titled or sectioned
  // 3. Family-friendly all-ages activity (e.g. Leisure Swim, Leisure Skate, Shinny, Open Gym)
  const isCappedKids = ageMax !== null && ageMax <= 14;
  const isAllowedAllAges = PFR_FAMILY_ALL_AGES_ALLOW.some((re) => re.test(combined));

  if (!isCappedKids && !isExplicitlyKids && !isAllowedAllAges) {
    return null;
  }

  const prog = categorizePfrProgram(title, section, ageMax);
  return {
    ...prog,
    ageMin,
    ageMax,
    ageLabel: formatAgeRange(ageMin, ageMax),
  };
}

export function categorizePfrProgram(title, section, ageMax = null) {
  const t = title.toLowerCase();
  const s = section.toLowerCase();

  // Swim
  if (s.includes('swim') || t.includes('swim')) {
    if (t.includes('preschool') || (ageMax !== null && ageMax <= 5)) {
      return { category: 'Swim', programSlug: 'preschool-swim', programTitle: 'Preschool Swim', emoji: '👶' };
    }
    return { category: 'Swim', programSlug: 'leisure-swim', programTitle: 'Leisure Swim', emoji: '🏊' };
  }

  // Skate
  if (s.includes('skate') || t.includes('skate') || t.includes('shinny') || t.includes('ice')) {
    if (t.includes('shinny')) {
      return { category: 'Skate', programSlug: 'kids-family-shinny', programTitle: 'Kids & Family Shinny', emoji: '🏒' };
    }
    if (t.includes('figure') || t.includes('breakdancing')) {
      return { category: 'Skate', programSlug: 'figure-skating-ice-play', programTitle: 'Figure Skating & Ice Play', emoji: '❄️' };
    }
    return { category: 'Skate', programSlug: 'leisure-skate', programTitle: 'Leisure Skate', emoji: '⛸️' };
  }

  // Early years & Play & Arts
  if (t.includes('indoor playground')) {
    return { category: 'Play & Arts', programSlug: 'indoor-playground', programTitle: 'Indoor Playground', emoji: '🛝' };
  }
  if (s.includes('early years') || t.includes('recreation fun and play')) {
    return { category: 'Play & Arts', programSlug: 'early-years-play', programTitle: 'Early Years Play', emoji: '🧸' };
  }
  if (t.includes('rock wall') || t.includes('climbing')) {
    return { category: 'Sports', programSlug: 'rock-wall-climbing', programTitle: 'Rock Wall Climbing', emoji: '🧗' };
  }
  if (t.includes('open gym')) {
    return { category: 'Sports', programSlug: 'open-gym', programTitle: 'Open Gym', emoji: '🏟️' };
  }
  if (t.includes('basketball')) {
    return { category: 'Sports', programSlug: 'basketball', programTitle: 'Basketball', emoji: '🏀' };
  }
  if (t.includes('badminton')) {
    return { category: 'Sports', programSlug: 'badminton', programTitle: 'Badminton', emoji: '🏸' };
  }
  if (t.includes('table tennis')) {
    return { category: 'Sports', programSlug: 'table-tennis', programTitle: 'Table Tennis', emoji: '🏓' };
  }
  if (t.includes('pickleball')) {
    return { category: 'Sports', programSlug: 'pickleball', programTitle: 'Pickleball', emoji: '🥒' };
  }
  if (t.includes('volleyball')) {
    return { category: 'Sports', programSlug: 'volleyball', programTitle: 'Volleyball', emoji: '🏐' };
  }
  if (t.includes('soccer')) {
    return { category: 'Sports', programSlug: 'soccer', programTitle: 'Soccer', emoji: '⚽' };
  }
  if (t.includes('hockey')) {
    return { category: 'Sports', programSlug: 'ball-floor-hockey', programTitle: 'Ball & Floor Hockey', emoji: '🏑' };
  }
  if (t.includes('multi-sport') || t.includes('multisport') || s.includes('sports')) {
    return { category: 'Sports', programSlug: 'multi-sport', programTitle: 'Multi-Sport', emoji: '🏅' };
  }
  if (t.includes('tween zone') || t.includes('youth zone') || t.includes('open space')) {
    return { category: 'Play & Arts', programSlug: 'youth-tween-zone', programTitle: 'Youth & Tween Zone', emoji: '🌟' };
  }
  if (t.includes('computer')) {
    return { category: 'Play & Arts', programSlug: 'computer-lab', programTitle: 'Computer Lab', emoji: '💻' };
  }
  if (t.includes('game')) {
    return { category: 'Play & Arts', programSlug: 'games-board-games', programTitle: 'Games & Board Games', emoji: '🎲' };
  }
  if (t.includes('dance') || t.includes('music') || t.includes('karaoke')) {
    return { category: 'Play & Arts', programSlug: 'music-dance', programTitle: 'Music & Dance', emoji: '🎵' };
  }
  if (s.includes('arts') || t.includes('art') || t.includes('craft') || t.includes('paint') || t.includes('draw')) {
    return { category: 'Play & Arts', programSlug: 'arts-crafts', programTitle: 'Arts & Crafts', emoji: '🎨' };
  }
  if (t.includes('club')) {
    return { category: 'Play & Arts', programSlug: 'kids-social-clubs', programTitle: 'Kids Social Clubs', emoji: '🤝' };
  }

  return { category: 'Play & Arts', programSlug: 'kids-recreation-play', programTitle: 'Kids Play & Special Events', emoji: '🎈' };
}

/**
 * Curates and classifies a Toronto Public Library event record for kids (0–12) & families.
 */
export function curateTplEvent(event) {
  const status = String(event.Status || '').trim().toUpperCase();
  if (status === 'ENDED' || status === 'CANCELLED' || status === 'CANCELED') return null;

  const locationName = String(event.LocationName || '').trim();
  if (!locationName || /\b(online|virtual|zoom|youtube|livestream)\b/i.test(locationName)) {
    return null;
  }

  const audiences = String(event.Audiences || '');
  const hasPreschool = /preschool children|babies|toddlers|0-5/i.test(audiences);
  const hasSchoolAge = /school age children|6-12/i.test(audiences);
  const hasAllAges = /\b(all ages|family|families)\b/i.test(audiences);

  if (!hasPreschool && !hasSchoolAge && !hasAllAges) return null;

  const hasTeens = /teens|13-17/i.test(audiences);
  const hasAdults = /adults/i.test(audiences);

  let ageMin = 0;
  let ageMax = null;

  if (hasAllAges || (hasAdults && (hasPreschool || hasSchoolAge))) {
    ageMin = hasPreschool || hasAllAges ? 0 : 6;
    ageMax = null;
  } else if (hasPreschool && hasSchoolAge && hasTeens) {
    ageMin = 0;
    ageMax = 17;
  } else if (hasPreschool && hasSchoolAge) {
    ageMin = 0;
    ageMax = 12;
  } else if (hasPreschool) {
    ageMin = 0;
    ageMax = 5;
  } else if (hasSchoolAge && hasTeens) {
    ageMin = 6;
    ageMax = 17;
  } else if (hasSchoolAge) {
    ageMin = 6;
    ageMax = 12;
  }

  // In live TPL Open Data, RegistrationIsFull === "None" (string) means no registration required
  const regFullRaw = String(event.RegistrationIsFull ?? 'None').trim();
  const regClosed = String(event.RegistrationClosed ?? 'false').trim().toLowerCase() === 'true';
  const isFullRaw = String(event.IsFull ?? 'False').trim().toLowerCase() === 'true';

  const dropIn = regFullRaw.toLowerCase() === 'none' && !regClosed;
  const registrationFull = regFullRaw.toLowerCase() === 'true' || isFullRaw || regClosed;

  const prog = categorizeTplProgram(String(event.Title || ''), String(event.EventTypes || ''));

  return {
    ...prog,
    ageMin,
    ageMax,
    ageLabel: formatAgeRange(ageMin, ageMax),
    dropIn,
    registrationFull,
  };
}

export function categorizeTplProgram(title, eventTypes) {
  const combined = `${title} ${eventTypes}`.toLowerCase();

  if (
    combined.includes('storytime') ||
    combined.includes('reading') ||
    combined.includes('baby time') ||
    combined.includes('toddler time') ||
    combined.includes('family time') ||
    combined.includes('book club') ||
    combined.includes('literacy')
  ) {
    return { category: 'Library', programSlug: 'library-storytime', programTitle: 'Storytime & Reading', emoji: '📚' };
  }

  if (
    combined.includes('coding') ||
    combined.includes('robotics') ||
    combined.includes('science') ||
    combined.includes('engineering') ||
    combined.includes('steam') ||
    combined.includes('stem') ||
    combined.includes('snap circuit') ||
    combined.includes('scratch') ||
    combined.includes('minecraft') ||
    combined.includes('3d print')
  ) {
    return { category: 'Library', programSlug: 'library-stem-coding', programTitle: 'STEM & Coding', emoji: '🤖' };
  }

  if (
    combined.includes('craft') ||
    combined.includes('origami') ||
    combined.includes('lego') ||
    combined.includes('art') ||
    combined.includes('draw') ||
    combined.includes('paint') ||
    combined.includes('clay') ||
    combined.includes('maker') ||
    combined.includes('knit') ||
    combined.includes('crochet')
  ) {
    return { category: 'Library', programSlug: 'library-crafts-play', programTitle: 'Crafts & Creative Play', emoji: '✂️' };
  }

  if (
    combined.includes('chess') ||
    combined.includes('game') ||
    combined.includes('homework') ||
    combined.includes('pokemon') ||
    combined.includes('pokémon') ||
    combined.includes('puzzle') ||
    combined.includes('club')
  ) {
    return { category: 'Library', programSlug: 'library-games-clubs', programTitle: 'Games & Clubs', emoji: '🧩' };
  }

  if (
    combined.includes('movie') ||
    combined.includes('film') ||
    combined.includes('music') ||
    combined.includes('puppet') ||
    combined.includes('magic') ||
    combined.includes('culture') ||
    combined.includes('concert') ||
    combined.includes('theatre')
  ) {
    return { category: 'Library', programSlug: 'library-movies-culture', programTitle: 'Movies & Culture', emoji: '🎬' };
  }

  return { category: 'Library', programSlug: 'library-kids-programs', programTitle: 'Library Kids Programs', emoji: '📖' };
}

export function normalizeDistrict(rawDistrict, wardName = '', postalCode = '') {
  const fsa = String(postalCode || '').trim().toUpperCase().slice(0, 3);
  const raw = String(rawDistrict || '').trim().toLowerCase();
  const ward = String(wardName || '').trim().toLowerCase();

  // Specific former-municipality districts from Parks & Rec
  if (raw === 'scarborough') return 'Scarborough';
  if (raw === 'etobicoke york' || raw === 'etobicoke') {
    if (/^M6[EMN]/.test(fsa) || ward.includes('york south-weston')) return 'York';
    return 'Etobicoke';
  }
  if (raw === 'north york') return 'North York';
  if (raw === 'york') return 'York';
  if (raw === 'east york') return 'East York';

  // Postal-code FSA disambiguation for 'Toronto and East York' and TPL branches
  if (/^M1/.test(fsa)) return 'Scarborough';
  if (/^M[89]/.test(fsa)) return 'Etobicoke';
  if (/^M[23]/.test(fsa) || fsa === 'M6A' || fsa === 'M6B' || fsa === 'M6L') return 'North York';
  if (/^M4[BCGHJ]$/.test(fsa)) return 'East York';
  if (/^M6[EMN]$/.test(fsa)) return 'York';

  // Ward-name fallback (primarily for TPL branches)
  if (ward.includes('scarborough')) return 'Scarborough';
  if (ward.includes('etobicoke')) return 'Etobicoke';
  if (
    ward.includes('willowdale') ||
    ward.includes('don valley') ||
    ward.includes('york centre') ||
    ward.includes('eglinton-lawrence') ||
    ward.includes('humber river-black creek')
  ) {
    return 'North York';
  }
  if (ward.includes('york south-weston')) return 'York';
  if (ward.includes('beaches-east york')) return 'East York';

  return 'Toronto';
}

export function parseIsoLocalTimeMinutes(isoString) {
  if (!isoString) return null;
  const m = String(isoString).match(/T(\d{2}):(\d{2})/);
  if (!m) return null;
  return Number.parseInt(m[1], 10) * 60 + Number.parseInt(m[2], 10);
}
