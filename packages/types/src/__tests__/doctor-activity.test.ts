import { describe, expect, it } from 'vitest';

import {
  CreateDoctorActivityInputSchema,
  formatIsoDateToDdMmYyyy,
  isDoctorActivityAuthorizedEmail,
  isDoctorActivityManagerEmail,
  parseDdMmYyyyToIso,
  UpdateDoctorActivityInputSchema,
} from '../doctor-activity.js';

describe('doctor-activity types & helpers', () => {
  it('authorizes only the 4 default accounts and 2 managers (case-insensitive)', () => {
    expect(isDoctorActivityAuthorizedEmail('domkar.parshlopharma@gmail.com')).toBe(true);
    expect(isDoctorActivityAuthorizedEmail('DOMKAR.PARSHLOPHARMA@GMAIL.COM')).toBe(true);
    expect(isDoctorActivityAuthorizedEmail('karbhariss@gmail.com')).toBe(true);
    expect(isDoctorActivityAuthorizedEmail('hemantbotre@gmail.com')).toBe(true);
    expect(isDoctorActivityAuthorizedEmail('  ParthBotre.51@gmail.com  ')).toBe(true);

    expect(isDoctorActivityAuthorizedEmail('other@parshlo.com')).toBe(false);
    expect(isDoctorActivityAuthorizedEmail('omkar.parshlopharma@gmail.com')).toBe(false);
    expect(isDoctorActivityAuthorizedEmail('')).toBe(false);
    expect(isDoctorActivityAuthorizedEmail(null)).toBe(false);

    expect(isDoctorActivityManagerEmail('hemantbotre@gmail.com')).toBe(true);
    expect(isDoctorActivityManagerEmail('parthbotre.51@gmail.com')).toBe(true);
    expect(isDoctorActivityManagerEmail('domkar.parshlopharma@gmail.com')).toBe(false);
    expect(isDoctorActivityManagerEmail('karbhariss@gmail.com')).toBe(false);
    expect(isDoctorActivityManagerEmail('other@parshlo.com')).toBe(false);
  });

  it('parses and formats dd/mm/yyyy dates strictly', () => {
    expect(parseDdMmYyyyToIso('26/12/2026')).toBe('2026-12-26');
    expect(parseDdMmYyyyToIso('29/02/2024')).toBe('2024-02-29');
    expect(parseDdMmYyyyToIso('29/02/2026')).toBeNull();
    expect(parseDdMmYyyyToIso('31/04/2026')).toBeNull();
    expect(parseDdMmYyyyToIso('2026-12-26')).toBeNull();
    expect(formatIsoDateToDdMmYyyy('2026-12-26')).toBe('26/12/2026');
  });

  it('validates create and update payloads', () => {
    expect(
      CreateDoctorActivityInputSchema.safeParse({
        doctorName: 'Dr. Mehta',
        region: 'Pune',
        designation: 'ORTHO',
        amountPaise: 250000,
        activityDate: '2026-12-26',
        note: 'CME session',
      }).success,
    ).toBe(true);

    expect(
      CreateDoctorActivityInputSchema.safeParse({
        doctorName: 'Dr. Mehta',
        region: 'Pune',
        designation: 'PHYSICIAN',
        amountPaise: 250000,
        activityDate: '2026-12-26',
      }).success,
    ).toBe(true);

    expect(
      CreateDoctorActivityInputSchema.safeParse({
        doctorName: 'Dr. Mehta',
        region: 'Pune',
        designation: 'CARDIO',
        amountPaise: 250000,
        activityDate: '2026-12-26',
      }).success,
    ).toBe(false);

    expect(
      CreateDoctorActivityInputSchema.safeParse({
        doctorName: 'Dr. Mehta',
        region: 'Pune',
        designation: 'GP',
        amountPaise: 0,
        activityDate: '2026-12-26',
      }).success,
    ).toBe(false);

    expect(UpdateDoctorActivityInputSchema.safeParse({}).success).toBe(false);
    expect(UpdateDoctorActivityInputSchema.safeParse({ note: null }).success).toBe(true);
  });
});
