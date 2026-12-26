import { z } from 'zod';

import { Role } from './auth.js';
import { EntityId, IsoDateString } from './common.js';

/**
 * Permanent owners/managers who can ALWAYS view Doctor Activity AND grant/revoke
 * access for other internal team members right inside the Doctor Activity window.
 */
export const DOCTOR_ACTIVITY_MANAGER_EMAILS = [
  'hemantbotre@gmail.com', // Hemant Botre
  'parthbotre.51@gmail.com', // Parth Botre
] as const;

/**
 * Initial default members seeded into DoctorActivityAccess by the migration.
 * Runtime access checks use the DB table + DOCTOR_ACTIVITY_MANAGER_EMAILS.
 */
export const DOCTOR_ACTIVITY_DEFAULT_EMAILS = [
  'domkar.parshlopharma@gmail.com', // Omkar Doiphode
  'karbhariss@gmail.com', // Somesh Karbhari
  'hemantbotre@gmail.com', // Hemant Botre
  'parthbotre.51@gmail.com', // Parth Botre
] as const;

const MANAGER_EMAIL_SET = new Set<string>(DOCTOR_ACTIVITY_MANAGER_EMAILS);
const DEFAULT_EMAIL_SET = new Set<string>(DOCTOR_ACTIVITY_DEFAULT_EMAILS);

export function isDoctorActivityManagerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return MANAGER_EMAIL_SET.has(email.trim().toLowerCase());
}

export function isDoctorActivityAuthorizedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return DEFAULT_EMAIL_SET.has(email.trim().toLowerCase());
}

export const DoctorDesignation = z.enum(['ORTHO', 'GYNAEC', 'GP', 'PHYSICIAN', 'OTHERS']);
export type DoctorDesignation = z.infer<typeof DoctorDesignation>;

export const DOCTOR_DESIGNATION_LABELS: Record<DoctorDesignation, string> = {
  ORTHO: 'Ortho',
  GYNAEC: 'Gynaec',
  GP: 'GP',
  PHYSICIAN: 'Physician',
  OTHERS: 'Others',
};

export const DoctorActivityAction = z.enum(['CREATED', 'UPDATED', 'DELETED']);
export type DoctorActivityAction = z.infer<typeof DoctorActivityAction>;

export const DoctorActivityPeriod = z.enum(['month', 'year', 'all']);
export type DoctorActivityPeriod = z.infer<typeof DoctorActivityPeriod>;

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

/** ISO calendar date (`YYYY-MM-DD`) validated against real calendar days. */
export const DoctorActivityDateIso = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date (dd/mm/yyyy)')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    if (y === undefined || m === undefined || d === undefined) return false;
    return isRealCalendarDate(y, m, d);
  }, 'Invalid calendar date');

/** Converts `dd/mm/yyyy` to `YYYY-MM-DD`, returning null when invalid. */
export function parseDdMmYyyyToIso(value: string): string | null {
  const trimmed = value.trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (!isRealCalendarDate(year, month, day)) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Formats `YYYY-MM-DD` (or ISO timestamp prefix) as `dd/mm/yyyy`. */
export function formatIsoDateToDdMmYyyy(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

const MAX_AMOUNT_PAISE = 10_000_000_000; // ₹10 crore per single entry sanity cap

export const CreateDoctorActivityInputSchema = z.object({
  doctorName: z.string().trim().min(2, 'Doctor name is required').max(160),
  region: z.string().trim().min(2, 'Region is required').max(120),
  designation: DoctorDesignation,
  amountPaise: z
    .number()
    .int('Amount must be a whole number of paise')
    .positive('Amount must be greater than ₹0')
    .max(MAX_AMOUNT_PAISE, 'Amount exceeds the allowed maximum'),
  activityDate: DoctorActivityDateIso,
  note: z.string().trim().max(2000).nullable().optional(),
});
export type CreateDoctorActivityInput = z.infer<typeof CreateDoctorActivityInputSchema>;

export const UpdateDoctorActivityInputSchema = z
  .object({
    doctorName: z.string().trim().min(2, 'Doctor name is required').max(160).optional(),
    region: z.string().trim().min(2, 'Region is required').max(120).optional(),
    designation: DoctorDesignation.optional(),
    amountPaise: z
      .number()
      .int('Amount must be a whole number of paise')
      .positive('Amount must be greater than ₹0')
      .max(MAX_AMOUNT_PAISE, 'Amount exceeds the allowed maximum')
      .optional(),
    activityDate: DoctorActivityDateIso.optional(),
    note: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((data) => Object.values(data as Record<string, unknown>).some((v) => v !== undefined), {
    message: 'Provide at least one field to update',
  });
export type UpdateDoctorActivityInput = z.infer<typeof UpdateDoctorActivityInputSchema>;

export const GrantDoctorActivityAccessInputSchema = z.object({
  userId: EntityId,
});
export type GrantDoctorActivityAccessInput = z.infer<typeof GrantDoctorActivityAccessInputSchema>;

export const DoctorActivityAccessStatusView = z.object({
  canAccess: z.boolean(),
  canManageAccess: z.boolean(),
});
export type DoctorActivityAccessStatusView = z.infer<typeof DoctorActivityAccessStatusView>;

export const DoctorActivityAccessMemberView = z.object({
  userId: EntityId,
  fullName: z.string(),
  email: z.string().email(),
  roles: z.array(Role),
  isManager: z.boolean(),
  canRevoke: z.boolean(),
  grantedAt: IsoDateString.nullable(),
  grantedByName: z.string().nullable(),
});
export type DoctorActivityAccessMemberView = z.infer<typeof DoctorActivityAccessMemberView>;

export const DoctorActivityEligibleUserView = z.object({
  userId: EntityId,
  fullName: z.string(),
  email: z.string().email(),
  roles: z.array(Role),
});
export type DoctorActivityEligibleUserView = z.infer<typeof DoctorActivityEligibleUserView>;

export const DoctorActivityActorView = z.object({
  id: EntityId,
  fullName: z.string(),
  email: z.string().email(),
});
export type DoctorActivityActorView = z.infer<typeof DoctorActivityActorView>;

export const DoctorActivityView = z.object({
  id: EntityId,
  doctorName: z.string(),
  region: z.string(),
  designation: DoctorDesignation,
  amountPaise: z.number().int().nonnegative(),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().nullable(),
  createdBy: DoctorActivityActorView,
  updatedBy: DoctorActivityActorView,
  createdAt: IsoDateString,
  updatedAt: IsoDateString,
  editCount: z.number().int().nonnegative(),
});
export type DoctorActivityView = z.infer<typeof DoctorActivityView>;

export const DoctorActivityChangeView = z.object({
  field: z.string(),
  from: z.string().nullable(),
  to: z.string().nullable(),
});
export type DoctorActivityChangeView = z.infer<typeof DoctorActivityChangeView>;

export const DoctorActivityAuditView = z.object({
  id: EntityId,
  activityId: EntityId,
  action: DoctorActivityAction,
  actor: DoctorActivityActorView,
  changes: z.array(DoctorActivityChangeView),
  createdAt: IsoDateString,
});
export type DoctorActivityAuditView = z.infer<typeof DoctorActivityAuditView>;

export const DoctorActivitySummaryBucket = z.object({
  key: z.string(),
  label: z.string(),
  count: z.number().int().nonnegative(),
  totalPaise: z.number().int().nonnegative(),
  sharePercent: z.number().nonnegative(),
});
export type DoctorActivitySummaryBucket = z.infer<typeof DoctorActivitySummaryBucket>;

export const DoctorActivityMonthlyTrendRow = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  count: z.number().int().nonnegative(),
  totalPaise: z.number().int().nonnegative(),
});
export type DoctorActivityMonthlyTrendRow = z.infer<typeof DoctorActivityMonthlyTrendRow>;

export const DoctorActivityAnalyticsView = z.object({
  period: DoctorActivityPeriod,
  year: z.number().int().nullable(),
  month: z.number().int().min(1).max(12).nullable(),
  totalPaise: z.number().int().nonnegative(),
  activityCount: z.number().int().nonnegative(),
  uniqueDoctors: z.number().int().nonnegative(),
  activeRegions: z.number().int().nonnegative(),
  thisMonthPaise: z.number().int().nonnegative(),
  thisYearPaise: z.number().int().nonnegative(),
  allTimePaise: z.number().int().nonnegative(),
  byDoctor: z.array(DoctorActivitySummaryBucket),
  byRegion: z.array(DoctorActivitySummaryBucket),
  byDesignation: z.array(DoctorActivitySummaryBucket),
  monthlyTrend: z.array(DoctorActivityMonthlyTrendRow),
});
export type DoctorActivityAnalyticsView = z.infer<typeof DoctorActivityAnalyticsView>;

export const DoctorActivityDashboardView = z.object({
  activities: z.array(DoctorActivityView),
  analytics: DoctorActivityAnalyticsView,
  availableRegions: z.array(z.string()),
  availableDoctors: z.array(z.string()),
  availableYears: z.array(z.number().int()),
  canManageAccess: z.boolean(),
  accessMembers: z.array(DoctorActivityAccessMemberView),
  eligibleUsers: z.array(DoctorActivityEligibleUserView),
});
export type DoctorActivityDashboardView = z.infer<typeof DoctorActivityDashboardView>;
