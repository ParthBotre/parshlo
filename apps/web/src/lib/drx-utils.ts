const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Normalizes a doctor name into a stable case- and whitespace-insensitive lookup key.
 * Matches `normalizeKey` in `apps/api/src/modules/doctor-activity/doctor-activity.service.ts`.
 */
export function normalizeDoctorKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildDoctorDetailHref(doctorName: string): string {
  return `/admin/drx/doctor/${encodeURIComponent(normalizeDoctorKey(doctorName))}`;
}

export function safeDecodeDoctorKey(raw: string): string {
  try {
    return normalizeDoctorKey(decodeURIComponent(raw));
  } catch {
    return normalizeDoctorKey(raw);
  }
}

export function getIstYearMonth(): { year: number; month: number } {
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  return { year: ist.getUTCFullYear(), month: ist.getUTCMonth() + 1 };
}
