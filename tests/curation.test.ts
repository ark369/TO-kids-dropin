import { describe, expect, it } from 'vitest';
import {
  curatePfrSession,
  curateTplEvent,
  formatAgeRange,
  normalizeDistrict,
  parseAge,
} from '../scripts/curation.mjs';

describe('PFR kids curation', () => {
  it('parses ages and treats 98+ or None as open-ended', () => {
    expect(parseAge('0')).toBe(0);
    expect(parseAge('12')).toBe(12);
    expect(parseAge('98')).toBeNull();
    expect(parseAge('99')).toBeNull();
    expect(parseAge('None')).toBeNull();
    expect(formatAgeRange(0, null)).toBe('All ages');
    expect(formatAgeRange(6, 12)).toBe('6–12 yrs');
    expect(formatAgeRange(6, null)).toBe('6+ yrs');
  });

  it('includes kids-specific and family-friendly All-Ages PFR drop-ins', () => {
    const preschoolSwim = curatePfrSession({
      'Course Title': 'Leisure Swim: Preschool',
      Section: 'Swim - Drop-In',
      'Age Min': '0',
      'Age Max': '5',
    });
    expect(preschoolSwim).toMatchObject({
      category: 'Swim',
      programSlug: 'preschool-swim',
      ageMin: 0,
      ageMax: 5,
    });

    const leisureSkate = curatePfrSession({
      'Course Title': 'Leisure Skate',
      Section: 'Skate - Drop-In',
      'Age Min': '0',
      'Age Max': 'None',
    });
    expect(leisureSkate).toMatchObject({
      category: 'Skate',
      programSlug: 'leisure-skate',
      ageMin: 0,
      ageMax: null,
    });

    const playground = curatePfrSession({
      'Course Title': 'Indoor Playground with Caregiver',
      Section: 'Hobbies and Interests - Drop-In',
      'Age Min': '1',
      'Age Max': '12',
    });
    expect(playground).toMatchObject({
      category: 'Play & Arts',
      programSlug: 'indoor-playground',
      ageMin: 1,
      ageMax: 12,
    });

    const kidsBball = curatePfrSession({
      'Course Title': 'Basketball with Family',
      Section: 'Sports - Drop-In',
      'Age Min': '6',
      'Age Max': '12',
    });
    expect(kidsBball).toMatchObject({
      category: 'Sports',
      programSlug: 'basketball',
    });
  });

  it('excludes adult-skewed 0+/7+ and 13+ PFR sessions', () => {
    expect(
      curatePfrSession({
        'Course Title': 'Lane Swim',
        Section: 'Swim - Drop-In',
        'Age Min': '7',
        'Age Max': 'None',
      })
    ).toBeNull();

    expect(
      curatePfrSession({
        'Course Title': 'Walking/Running Track',
        Section: 'FitnessTO - Drop-In',
        'Age Min': '0',
        'Age Max': 'None',
      })
    ).toBeNull();

    expect(
      curatePfrSession({
        'Course Title': 'Weight/Cardio Room',
        Section: 'FitnessTO - Drop-In',
        'Age Min': '13',
        'Age Max': 'None',
      })
    ).toBeNull();

    expect(
      curatePfrSession({
        'Course Title': 'Aquatic Fitness: Shallow',
        Section: 'Reserve a Spot - Aquatic Fitness',
        'Age Min': '13',
        'Age Max': 'None',
      })
    ).toBeNull();

    expect(
      curatePfrSession({
        'Course Title': 'Shinny: Adult',
        Section: 'Skate - Drop-In',
        'Age Min': '19',
        'Age Max': 'None',
      })
    ).toBeNull();
  });
});

describe('TPL kids event curation and drop-in classification', () => {
  it('classifies RegistrationIsFull === "None" as true drop-in', () => {
    const res = curateTplEvent({
      Title: 'Family Time',
      LocationName: 'Riverdale',
      Audiences: 'Preschool Children (0-5)',
      EventTypes: 'Reading Programs & Storytimes',
      RegistrationIsFull: 'None',
      RegistrationClosed: 'false',
      IsFull: 'False',
      Status: 'ACTIVE',
    });
    expect(res).toMatchObject({
      category: 'Library',
      programSlug: 'library-storytime',
      ageMin: 0,
      ageMax: 5,
      dropIn: true,
      registrationFull: false,
    });
  });

  it('classifies RegistrationIsFull === "False"/"True" as free registration', () => {
    const openReg = curateTplEvent({
      Title: 'Robotics Workshops for Youth',
      LocationName: 'Albion',
      Audiences: 'School Age Children (6-12)',
      EventTypes: 'Coding & Robotics',
      RegistrationIsFull: 'False',
      RegistrationClosed: 'false',
      IsFull: 'False',
      Status: 'ACTIVE',
    });
    expect(openReg).toMatchObject({
      programSlug: 'library-stem-coding',
      ageMin: 6,
      ageMax: 12,
      dropIn: false,
      registrationFull: false,
    });

    const fullReg = curateTplEvent({
      Title: 'Parent/Child Book Club',
      LocationName: 'Danforth/Coxwell',
      Audiences: 'School Age Children (6-12)',
      EventTypes: 'Book Clubs',
      RegistrationIsFull: 'True',
      RegistrationClosed: 'false',
      IsFull: 'True',
      Status: 'UPCOMING',
    });
    expect(fullReg).toMatchObject({
      dropIn: false,
      registrationFull: true,
    });
  });

  it('excludes adult-only, virtual, and ended TPL events', () => {
    expect(
      curateTplEvent({
        Title: 'SP Book Club',
        LocationName: 'Spadina Road',
        Audiences: 'Adults (18+)',
        Status: 'ACTIVE',
        RegistrationIsFull: 'None',
      })
    ).toBeNull();

    expect(
      curateTplEvent({
        Title: 'Online Storytime',
        LocationName: 'Virtual / Online',
        Audiences: 'Preschool Children (0-5)',
        Status: 'ACTIVE',
        RegistrationIsFull: 'None',
      })
    ).toBeNull();

    expect(
      curateTplEvent({
        Title: 'Family Time',
        LocationName: 'Riverdale',
        Audiences: 'Preschool Children (0-5)',
        Status: 'ENDED',
        RegistrationIsFull: 'None',
      })
    ).toBeNull();
  });
});

describe('District normalization', () => {
  it('distinguishes Toronto from East York and North York via postal code and ward', () => {
    expect(normalizeDistrict('Toronto and East York', '', 'M5V 1A1')).toBe('Toronto');
    expect(normalizeDistrict('Toronto and East York', '', 'M4C 1A1')).toBe('East York');
    expect(normalizeDistrict('', 'Eglinton-Lawrence', 'M5M 1X1')).toBe('North York');
    expect(normalizeDistrict('Etobicoke York', '', 'M6N 1A1')).toBe('York');
    expect(normalizeDistrict('Etobicoke York', '', 'M9A 1A1')).toBe('Etobicoke');
    expect(normalizeDistrict('Scarborough', '', 'M1B 1A1')).toBe('Scarborough');
  });
});

