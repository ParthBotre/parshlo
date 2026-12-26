'use client';

import {
  DOCTOR_DESIGNATION_LABELS,
  DoctorDesignation,
  formatIsoDateToDdMmYyyy,
  parseDdMmYyyyToIso,
  type DoctorActivityAuditView,
  type DoctorActivityDashboardView,
  type DoctorActivityPeriod,
  type DoctorActivitySummaryBucket,
  type DoctorActivityView,
} from '@parshlo/types';
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  IndianRupee,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';

import { AdminEmptyState, AdminNotice, AdminStatCard } from '@/components/admin/admin-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { buildDoctorDetailHref, getIstYearMonth, normalizeDoctorKey } from '@/lib/drx-utils';
import { formatDateTimeIst } from '@/lib/format-datetime';
import { cn, formatINR } from '@/lib/utils';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function designationBadgeVariant(
  designation: DoctorDesignation,
): 'default' | 'secondary' | 'warning' | 'success' {
  switch (designation) {
    case 'ORTHO':
      return 'default';
    case 'GYNAEC':
      return 'success';
    case 'GP':
      return 'warning';
    case 'PHYSICIAN':
      return 'default';
    case 'OTHERS':
      return 'secondary';
  }
}

function formatYearMonth(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const monthIdx = Number(match[2]) - 1;
  return `${SHORT_MONTHS[monthIdx] ?? match[2]} ${match[1]}`;
}

function todayDdMmYyyy(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const d = String(ist.getUTCDate()).padStart(2, '0');
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const y = String(ist.getUTCFullYear());
  return `${d}/${m}/${y}`;
}

function maskDdMmYyyy(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseRupeesToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[,₹\s]/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const paise = Math.round(Number(cleaned) * 100);
  if (!Number.isSafeInteger(paise) || paise <= 0) return null;
  return paise;
}

function readProblem(json: unknown, fallback: string): string {
  if (json && typeof json === 'object' && 'detail' in json) {
    const detail = (json as { detail?: unknown }).detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
  }
  return fallback;
}

const ACTIVITY_STATES = ['Maharashtra', 'Goa'] as const;
type ActivityState = (typeof ACTIVITY_STATES)[number];

const MAHARASHTRA_CITIES = [
  'Pune',
  'PCMC',
  'Kolhapur',
  'Dapoli',
  'Solapur',
  'Beed',
  'Aurangabad',
  'Satara',
  'Parbhani',
  'Mumbai',
  'Navi Mumbai',
  'Thane',
  'Nagpur',
  'Nashik',
  'Ahmednagar',
  'Sangli',
  'Ratnagiri',
  'Latur',
  'Nanded',
  'Jalgaon',
  'Amravati',
  'Akola',
  'Ichalkaranji',
  'Karad',
  'Baramati',
  'Chiplun',
  'Wardha',
  'Chandrapur',
  'Panvel',
  'Kalyan-Dombivli',
] as const;

function parseStoredRegion(region: string): { state: ActivityState; city: string } {
  const trimmed = region.trim();
  if (trimmed.toLowerCase() === 'goa') {
    return { state: 'Goa', city: '' };
  }
  const mhSuffix = /,\s*maharashtra$/i;
  if (mhSuffix.test(trimmed)) {
    return { state: 'Maharashtra', city: trimmed.replace(mhSuffix, '').trim() };
  }
  return { state: 'Maharashtra', city: trimmed };
}

function formatRegionForSave(state: ActivityState, city: string): string {
  if (state === 'Goa') return 'Goa';
  return `${city.trim()}, Maharashtra`;
}

interface FormState {
  doctorName: string;
  state: ActivityState;
  city: string;
  designation: DoctorDesignation;
  amountRupees: string;
  activityDate: string; // dd/mm/yyyy
  note: string;
}

type ActivitySortOption =
  | 'date-desc'
  | 'date-asc'
  | 'doctor-asc'
  | 'doctor-desc'
  | 'amount-desc'
  | 'amount-asc';

function buildBuckets(
  entries: Map<string, { label: string; count: number; totalPaise: number }>,
  grandTotalPaise: number,
): DoctorActivitySummaryBucket[] {
  return Array.from(entries.entries())
    .map(([key, item]) => ({
      key,
      label: item.label,
      count: item.count,
      totalPaise: item.totalPaise,
      sharePercent:
        grandTotalPaise > 0 ? Math.round((item.totalPaise / grandTotalPaise) * 1000) / 10 : 0,
    }))
    .sort(
      (a, b) => b.totalPaise - a.totalPaise || b.count - a.count || a.label.localeCompare(b.label),
    );
}

function emptyForm(): FormState {
  return {
    doctorName: '',
    state: 'Maharashtra',
    city: '',
    designation: 'ORTHO',
    amountRupees: '',
    activityDate: todayDdMmYyyy(),
    note: '',
  };
}

export function DoctorActivityPanel({
  initialData,
  lockedDoctor,
}: {
  initialData: DoctorActivityDashboardView;
  lockedDoctor?: { key: string; name: string };
}): JSX.Element {
  const doctorListId = useId();
  const regionListId = useId();
  const isDoctorDetail = Boolean(lockedDoctor);

  const [data, setData] = useState<DoctorActivityDashboardView>(initialData);
  const [period, setPeriod] = useState<DoctorActivityPeriod>(initialData.analytics.period);
  const [year, setYear] = useState<number>(initialData.analytics.year ?? getIstYearMonth().year);
  const [month, setMonth] = useState<number>(
    initialData.analytics.month ?? getIstYearMonth().month,
  );
  const [doctorFilter, setDoctorFilter] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [designationFilter, setDesignationFilter] = useState<DoctorDesignation | ''>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<ActivitySortOption>('date-desc');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DoctorActivityView | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [historyTarget, setHistoryTarget] = useState<DoctorActivityView | null>(null);
  const [historyEntries, setHistoryEntries] = useState<DoctorActivityAuditView[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [accessOpen, setAccessOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const fetchDashboard = useCallback(
    async (opts?: {
      period?: DoctorActivityPeriod;
      year?: number;
      month?: number;
      region?: string;
      designation?: DoctorDesignation | '';
      q?: string;
    }) => {
      const nextPeriod = opts?.period ?? period;
      const nextYear = opts?.year ?? year;
      const nextMonth = opts?.month ?? month;
      const nextRegion = opts?.region ?? regionFilter;
      const nextDesignation = opts?.designation ?? designationFilter;
      const nextQuery = opts?.q ?? appliedSearch;

      const params = new URLSearchParams();
      if (isDoctorDetail) {
        // Always fetch the full dataset on the doctor profile page so lifetime
        // KPIs, date range, regions, and designations stay accurate across filters.
        params.set('period', 'all');
      } else {
        params.set('period', nextPeriod);
        if (nextPeriod !== 'all') params.set('year', String(nextYear));
        if (nextPeriod === 'month') params.set('month', String(nextMonth));
        if (nextRegion) params.set('region', nextRegion);
        if (nextDesignation) params.set('designation', nextDesignation);
        if (nextQuery.trim()) params.set('q', nextQuery.trim());
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/doctor-activity?${params.toString()}`, {
          cache: 'no-store',
        });
        const json: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          setError(readProblem(json, 'Could not load DRx data.'));
          return;
        }
        setData(json as DoctorActivityDashboardView);
      } catch {
        setError('Network error while loading DRx.');
      } finally {
        setLoading(false);
      }
    },
    [appliedSearch, designationFilter, isDoctorDetail, month, period, regionFilter, year],
  );

  // Debounce search input cleanly.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== appliedSearch) {
        setAppliedSearch(searchInput);
        setPage(1);
        if (!isDoctorDetail) {
          void fetchDashboard({ q: searchInput });
        }
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [appliedSearch, fetchDashboard, isDoctorDetail, searchInput]);

  // Allow Escape key to close the audit history modal.
  useEffect(() => {
    if (!historyTarget) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setHistoryTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyTarget]);

  const allDoctorRows = useMemo(() => {
    if (!lockedDoctor) return [];
    return data.activities.filter((row) => normalizeDoctorKey(row.doctorName) === lockedDoctor.key);
  }, [data.activities, lockedDoctor]);

  const doctorProfile = useMemo(() => {
    if (!lockedDoctor) return null;
    const ist = getIstYearMonth();
    const yearSet = new Set<number>([ist.year]);
    const regionSet = new Map<string, string>();
    const designationSet = new Set<DoctorDesignation>();
    let thisMonthPaise = 0;
    let thisYearPaise = 0;
    let allTimePaise = 0;
    let firstDate: string | null = null;
    let lastDate: string | null = null;

    for (const row of allDoctorRows) {
      const y = Number(row.activityDate.slice(0, 4));
      const m = Number(row.activityDate.slice(5, 7));
      yearSet.add(y);
      allTimePaise += row.amountPaise;
      if (y === ist.year) {
        thisYearPaise += row.amountPaise;
        if (m === ist.month) {
          thisMonthPaise += row.amountPaise;
        }
      }
      const regKey = normalizeDoctorKey(row.region);
      if (!regionSet.has(regKey)) {
        regionSet.set(regKey, row.region.trim());
      }
      designationSet.add(row.designation);
      if (!firstDate || row.activityDate < firstDate) firstDate = row.activityDate;
      if (!lastDate || row.activityDate > lastDate) lastDate = row.activityDate;
    }

    const latestRow: DoctorActivityView | null = allDoctorRows.at(0) ?? null;

    return {
      thisMonthPaise,
      thisYearPaise,
      allTimePaise,
      totalCount: allDoctorRows.length,
      avgPaise: allDoctorRows.length > 0 ? Math.round(allTimePaise / allDoctorRows.length) : 0,
      firstDate,
      lastDate,
      regions: Array.from(regionSet.values()).sort((a, b) => a.localeCompare(b)),
      designations: Array.from(designationSet),
      availableYears: Array.from(yearSet).sort((a, b) => b - a),
      latestRow,
    };
  }, [allDoctorRows, lockedDoctor]);

  const openCreateForm = (): void => {
    setEditing(null);
    if (lockedDoctor && doctorProfile) {
      const parsedRegion = doctorProfile.latestRow
        ? parseStoredRegion(doctorProfile.latestRow.region)
        : { state: 'Maharashtra' as ActivityState, city: '' };
      setForm({
        doctorName: doctorProfile.latestRow?.doctorName ?? lockedDoctor.name,
        state: parsedRegion.state,
        city: parsedRegion.city,
        designation: doctorProfile.latestRow?.designation ?? 'ORTHO',
        amountRupees: '',
        activityDate: todayDdMmYyyy(),
        note: '',
      });
    } else {
      setForm(emptyForm());
    }
    setFormError(null);
    setNotice(null);
    setFormOpen(true);
  };

  const openEditForm = (row: DoctorActivityView): void => {
    setEditing(row);
    const rupeeNum = row.amountPaise / 100;
    const parsedRegion = parseStoredRegion(row.region);
    setForm({
      doctorName: row.doctorName,
      state: parsedRegion.state,
      city: parsedRegion.city,
      designation: row.designation,
      amountRupees: rupeeNum % 1 === 0 ? String(rupeeNum) : rupeeNum.toFixed(2),
      activityDate: formatIsoDateToDdMmYyyy(row.activityDate),
      note: row.note ?? '',
    });
    setFormError(null);
    setNotice(null);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFormError(null);

    const doctorName = form.doctorName.trim();
    const city = form.city.trim();
    const region = formatRegionForSave(form.state, city);
    const amountPaise = parseRupeesToPaise(form.amountRupees);
    const isoDate = parseDdMmYyyyToIso(form.activityDate);

    if (doctorName.length < 2) {
      setFormError('Please enter the doctor name.');
      return;
    }
    if (form.state === 'Maharashtra' && city.length < 2) {
      setFormError('Please enter or select a city in Maharashtra.');
      return;
    }
    if (!amountPaise) {
      setFormError('Please enter a valid positive amount in rupees (e.g. 2500 or 2500.50).');
      return;
    }
    if (!isoDate) {
      setFormError('Please enter a valid date in dd/mm/yyyy format.');
      return;
    }

    const payload = {
      doctorName,
      region,
      designation: form.designation,
      amountPaise,
      activityDate: isoDate,
      note: form.note.trim() ? form.note.trim() : null,
    };

    setSubmitting(true);
    try {
      const url = editing
        ? `/api/admin/doctor-activity/${encodeURIComponent(editing.id)}`
        : '/api/admin/doctor-activity';
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setFormError(readProblem(json, 'Could not save activity.'));
        return;
      }
      setNotice(
        editing
          ? `Updated activity for ${doctorName}. Edit recorded in history.`
          : `Logged activity for ${doctorName} (${formatINR(amountPaise)}).`,
      );
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm());
      await fetchDashboard();
    } catch {
      setFormError('Network error while saving activity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row: DoctorActivityView): Promise<void> => {
    const confirmed = window.confirm(
      `Remove the activity for ${row.doctorName} (${formatINR(row.amountPaise)} on ${formatIsoDateToDdMmYyyy(row.activityDate)})?\n\nIts audit record is preserved safely.`,
    );
    if (!confirmed) return;

    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/doctor-activity/${encodeURIComponent(row.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const json: unknown = await res.json().catch(() => null);
        setError(readProblem(json, 'Could not remove activity.'));
        return;
      }
      setNotice(`Removed activity for ${row.doctorName}.`);
      await fetchDashboard();
    } catch {
      setError('Network error while removing activity.');
    }
  };

  const openHistory = async (row: DoctorActivityView): Promise<void> => {
    setHistoryTarget(row);
    setHistoryEntries([]);
    setHistoryError(null);
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/admin/doctor-activity/${encodeURIComponent(row.id)}/history`, {
        cache: 'no-store',
      });
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setHistoryError(readProblem(json, 'Could not load audit history.'));
        return;
      }
      setHistoryEntries(json as DoctorActivityAuditView[]);
    } catch {
      setHistoryError('Network error while loading audit history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleGrantAccess = async (): Promise<void> => {
    if (!selectedUserId) return;
    setAccessBusy(true);
    setAccessError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/doctor-activity/access', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: selectedUserId }),
      });
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setAccessError(readProblem(json, 'Could not grant access.'));
        return;
      }
      const lists = json as Pick<DoctorActivityDashboardView, 'accessMembers' | 'eligibleUsers'>;
      setData((prev) => ({
        ...prev,
        accessMembers: lists.accessMembers,
        eligibleUsers: lists.eligibleUsers,
      }));
      setSelectedUserId('');
      setNotice('Access granted. They can now view and edit DRx.');
    } catch {
      setAccessError('Network error while granting access.');
    } finally {
      setAccessBusy(false);
    }
  };

  const handleRevokeAccess = async (userId: string, fullName: string): Promise<void> => {
    if (
      !window.confirm(
        `Remove ${fullName}'s access to DRx?\n\nThey will immediately lose access to view and edit this section.`,
      )
    ) {
      return;
    }
    setAccessBusy(true);
    setAccessError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/doctor-activity/access/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setAccessError(readProblem(json, 'Could not revoke access.'));
        return;
      }
      const lists = json as Pick<DoctorActivityDashboardView, 'accessMembers' | 'eligibleUsers'>;
      setData((prev) => ({
        ...prev,
        accessMembers: lists.accessMembers,
        eligibleUsers: lists.eligibleUsers,
      }));
      setNotice(`Removed DRx access for ${fullName}.`);
    } catch {
      setAccessError('Network error while revoking access.');
    } finally {
      setAccessBusy(false);
    }
  };

  const citySuggestions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of MAHARASHTRA_CITIES) {
      seen.set(c.toLowerCase(), c);
    }
    for (const reg of data.availableRegions) {
      const parsed = parseStoredRegion(reg);
      if (parsed.state === 'Maharashtra' && parsed.city) {
        const key = parsed.city.toLowerCase();
        if (!seen.has(key)) seen.set(key, parsed.city);
      }
    }
    return Array.from(seen.values());
  }, [data.availableRegions]);

  const doctorFilteredActivities = useMemo(() => {
    if (lockedDoctor) {
      const q = appliedSearch.trim().toLowerCase();
      return allDoctorRows.filter((row) => {
        if (period === 'year' && Number(row.activityDate.slice(0, 4)) !== year) return false;
        if (
          period === 'month' &&
          (Number(row.activityDate.slice(0, 4)) !== year ||
            Number(row.activityDate.slice(5, 7)) !== month)
        ) {
          return false;
        }
        if (regionFilter && normalizeDoctorKey(row.region) !== normalizeDoctorKey(regionFilter)) {
          return false;
        }
        if (designationFilter && row.designation !== designationFilter) return false;
        if (q) {
          const hay = [
            row.doctorName,
            row.region,
            DOCTOR_DESIGNATION_LABELS[row.designation],
            row.note ?? '',
            row.createdBy.fullName,
            row.updatedBy.fullName,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }
    if (!doctorFilter) return data.activities;
    const target = normalizeDoctorKey(doctorFilter);
    return data.activities.filter((row) => normalizeDoctorKey(row.doctorName) === target);
  }, [
    allDoctorRows,
    appliedSearch,
    data.activities,
    designationFilter,
    doctorFilter,
    lockedDoctor,
    month,
    period,
    regionFilter,
    year,
  ]);

  const sortedActivities = useMemo(() => {
    const copy = [...doctorFilteredActivities];
    switch (sortBy) {
      case 'date-asc':
        copy.sort(
          (a, b) =>
            a.activityDate.localeCompare(b.activityDate) || a.createdAt.localeCompare(b.createdAt),
        );
        break;
      case 'doctor-asc':
        copy.sort(
          (a, b) =>
            a.doctorName.localeCompare(b.doctorName) ||
            b.activityDate.localeCompare(a.activityDate),
        );
        break;
      case 'doctor-desc':
        copy.sort(
          (a, b) =>
            b.doctorName.localeCompare(a.doctorName) ||
            b.activityDate.localeCompare(a.activityDate),
        );
        break;
      case 'amount-desc':
        copy.sort(
          (a, b) => b.amountPaise - a.amountPaise || b.activityDate.localeCompare(a.activityDate),
        );
        break;
      case 'amount-asc':
        copy.sort(
          (a, b) => a.amountPaise - b.amountPaise || b.activityDate.localeCompare(a.activityDate),
        );
        break;
      case 'date-desc':
      default:
        copy.sort(
          (a, b) =>
            b.activityDate.localeCompare(a.activityDate) || b.createdAt.localeCompare(a.createdAt),
        );
        break;
    }
    return copy;
  }, [doctorFilteredActivities, sortBy]);

  const viewAnalytics = useMemo(() => {
    if (!doctorFilter && !lockedDoctor) return data.analytics;
    const doctorBuckets = new Map<string, { label: string; count: number; totalPaise: number }>();
    const regionBuckets = new Map<string, { label: string; count: number; totalPaise: number }>();
    const designationBuckets = new Map<
      string,
      { label: string; count: number; totalPaise: number }
    >();
    for (const d of DoctorDesignation.options) {
      designationBuckets.set(d, { label: DOCTOR_DESIGNATION_LABELS[d], count: 0, totalPaise: 0 });
    }
    const monthlyMap = new Map<string, { count: number; totalPaise: number }>();
    let totalPaise = 0;

    for (const row of doctorFilteredActivities) {
      totalPaise += row.amountPaise;

      const docKey = normalizeDoctorKey(row.doctorName);
      const existingDoc = doctorBuckets.get(docKey);
      if (existingDoc) {
        existingDoc.count += 1;
        existingDoc.totalPaise += row.amountPaise;
      } else {
        doctorBuckets.set(docKey, {
          label: row.doctorName.trim(),
          count: 1,
          totalPaise: row.amountPaise,
        });
      }

      const regKey = normalizeDoctorKey(row.region);
      const existingReg = regionBuckets.get(regKey);
      if (existingReg) {
        existingReg.count += 1;
        existingReg.totalPaise += row.amountPaise;
      } else {
        regionBuckets.set(regKey, {
          label: row.region.trim(),
          count: 1,
          totalPaise: row.amountPaise,
        });
      }

      const desBucket = designationBuckets.get(row.designation);
      if (desBucket) {
        desBucket.count += 1;
        desBucket.totalPaise += row.amountPaise;
      }

      const ym = row.activityDate.slice(0, 7);
      const existingMonth = monthlyMap.get(ym);
      if (existingMonth) {
        existingMonth.count += 1;
        existingMonth.totalPaise += row.amountPaise;
      } else {
        monthlyMap.set(ym, { count: 1, totalPaise: row.amountPaise });
      }
    }

    return {
      ...data.analytics,
      totalPaise,
      activityCount: doctorFilteredActivities.length,
      uniqueDoctors: doctorBuckets.size,
      activeRegions: regionBuckets.size,
      byDoctor: buildBuckets(doctorBuckets, totalPaise),
      byRegion: buildBuckets(regionBuckets, totalPaise),
      byDesignation: DoctorDesignation.options.map((d) => {
        const item = designationBuckets.get(d) ?? {
          label: DOCTOR_DESIGNATION_LABELS[d],
          count: 0,
          totalPaise: 0,
        };
        return {
          key: d,
          label: item.label,
          count: item.count,
          totalPaise: item.totalPaise,
          sharePercent: totalPaise > 0 ? Math.round((item.totalPaise / totalPaise) * 1000) / 10 : 0,
        };
      }),
      monthlyTrend: Array.from(monthlyMap.entries())
        .map(([m, item]) => ({ month: m, count: item.count, totalPaise: item.totalPaise }))
        .sort((a, b) => a.month.localeCompare(b.month)),
    };
  }, [data.analytics, doctorFilter, doctorFilteredActivities, lockedDoctor]);

  const totalPages = Math.max(1, Math.ceil(sortedActivities.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStartIdx = (safePage - 1) * pageSize;
  const pagedActivities = sortedActivities.slice(pageStartIdx, pageStartIdx + pageSize);

  const maxMonthlyPaise = useMemo(
    () => viewAnalytics.monthlyTrend.reduce((m, r) => Math.max(m, r.totalPaise), 0),
    [viewAnalytics.monthlyTrend],
  );

  const periodHeading =
    period === 'month'
      ? `${MONTH_NAMES[month - 1] ?? ''} ${year}`
      : period === 'year'
        ? `Year ${year}`
        : 'All Time';

  const yearOptions = doctorProfile ? doctorProfile.availableYears : data.availableYears;
  const regionOptions = doctorProfile ? doctorProfile.regions : data.availableRegions;
  const hasFilters = Boolean(
    (!isDoctorDetail && doctorFilter) || regionFilter || designationFilter || appliedSearch.trim(),
  );
  const avgFilteredPaise =
    viewAnalytics.activityCount > 0
      ? Math.round(viewAnalytics.totalPaise / viewAnalytics.activityCount)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Action + Quick Horizon Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="border-border/60 bg-card/60 rounded-lg border px-3 py-1.5 tabular-nums">
            <span className="text-muted-foreground me-1.5">This month:</span>
            <strong className="font-mono font-semibold">
              {formatINR(
                doctorProfile ? doctorProfile.thisMonthPaise : data.analytics.thisMonthPaise,
              )}
            </strong>
          </span>
          <span className="border-border/60 bg-card/60 rounded-lg border px-3 py-1.5 tabular-nums">
            <span className="text-muted-foreground me-1.5">This year:</span>
            <strong className="font-mono font-semibold">
              {formatINR(
                doctorProfile ? doctorProfile.thisYearPaise : data.analytics.thisYearPaise,
              )}
            </strong>
          </span>
          <span className="border-border/60 bg-card/60 rounded-lg border px-3 py-1.5 tabular-nums">
            <span className="text-muted-foreground me-1.5">All time:</span>
            <strong className="font-mono font-semibold">
              {formatINR(doctorProfile ? doctorProfile.allTimePaise : data.analytics.allTimePaise)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDoctorDetail && data.canManageAccess ? (
            <Button
              type="button"
              variant={accessOpen ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => {
                setAccessOpen((v) => !v);
                setAccessError(null);
              }}
            >
              <ShieldCheck className="me-1.5 h-4 w-4" aria-hidden="true" />
              Manage access
              <Badge variant="secondary" className="ms-2 px-1.5 py-0 text-[10px] tabular-nums">
                {data.accessMembers.length}
              </Badge>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            onClick={() => (formOpen && !editing ? setFormOpen(false) : openCreateForm())}
          >
            {formOpen && !editing ? (
              <>
                <X className="me-1.5 h-4 w-4" aria-hidden="true" />
                Close form
              </>
            ) : (
              <>
                <Plus className="me-1.5 h-4 w-4" aria-hidden="true" />
                Log activity
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Doctor Profile Metadata Card (detail view only) */}
      {lockedDoctor && doctorProfile ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {doctorProfile.designations.map((des) => (
                <Badge key={des} variant={designationBadgeVariant(des)} className="text-xs">
                  {DOCTOR_DESIGNATION_LABELS[des]}
                </Badge>
              ))}
              {doctorProfile.regions.map((reg) => (
                <Badge key={reg} variant="outline" className="gap-1 text-xs">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {reg}
                </Badge>
              ))}
            </div>
            <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs tabular-nums">
              <span>
                First activity:{' '}
                <strong className="text-foreground font-mono">
                  {doctorProfile.firstDate ? formatIsoDateToDdMmYyyy(doctorProfile.firstDate) : '—'}
                </strong>
              </span>
              <span>
                Latest activity:{' '}
                <strong className="text-foreground font-mono">
                  {doctorProfile.lastDate ? formatIsoDateToDdMmYyyy(doctorProfile.lastDate) : '—'}
                </strong>
              </span>
              <span>
                Total entries:{' '}
                <strong className="text-foreground font-mono">{doctorProfile.totalCount}</strong>
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Owner-only Manage Access panel (Parth Botre & Hemant Botre only) */}
      {!isDoctorDetail && data.canManageAccess && accessOpen ? (
        <Card className="border-primary/30 overflow-hidden">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">
                  DRx access control
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  Only Parth Botre and Hemant Botre can control who can view and edit this section.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAccessOpen(false)}
                aria-label="Close access panel"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {accessError ? (
              <div className="mb-4">
                <AdminNotice tone="error" title="Access update failed">
                  {accessError}
                </AdminNotice>
              </div>
            ) : null}

            <div className="border-border/60 divide-border/50 divide-y rounded-xl border">
              {data.accessMembers.map((member) => (
                <div
                  key={member.userId}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{member.fullName}</span>
                      {member.isManager ? (
                        <Badge variant="default" className="text-[10px]">
                          Owner · can manage access
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Can view &amp; edit
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {member.email}
                      {member.grantedByName && member.grantedAt
                        ? ` · Granted by ${member.grantedByName} on ${formatIsoDateToDdMmYyyy(member.grantedAt)}`
                        : ''}
                    </p>
                  </div>

                  {member.canRevoke ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={accessBusy}
                      className="text-destructive hover:text-destructive"
                      onClick={() => void handleRevokeAccess(member.userId, member.fullName)}
                    >
                      <UserMinus className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Remove access
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <select
                aria-label="Select team member to grant access"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={accessBusy || data.eligibleUsers.length === 0}
                className="border-input bg-background h-9 min-w-[220px] flex-1 rounded-lg border px-3 text-xs outline-none sm:max-w-sm"
              >
                <option value="">
                  {data.eligibleUsers.length === 0
                    ? 'All internal team members already have access'
                    : 'Select team member to grant access…'}
                </option>
                {data.eligibleUsers.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                disabled={accessBusy || !selectedUserId}
                onClick={() => void handleGrantAccess()}
              >
                <UserPlus className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Grant access
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {notice ? (
        <AdminNotice tone="info" title="Saved">
          {notice}
        </AdminNotice>
      ) : null}
      {error ? (
        <AdminNotice tone="error" title="Error">
          {error}
        </AdminNotice>
      ) : null}

      {/* Inline Create / Edit Form at the top */}
      {formOpen ? (
        <Card className="border-primary/30 overflow-hidden">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">
                  {editing ? 'Edit DRx Entry' : 'Log DRx Entry'}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {editing
                    ? `Originally filed by ${editing.createdBy.fullName}. Every edit is recorded with your name and timestamp.`
                    : 'Your name and timestamp will be automatically recorded as the filer.'}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFormOpen(false);
                  setEditing(null);
                  setFormError(null);
                }}
                aria-label="Close form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {formError ? (
              <div className="mb-4">
                <AdminNotice tone="error" title="Check form details">
                  {formError}
                </AdminNotice>
              </div>
            ) : null}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="da-doctor" className="text-xs font-medium">
                    Doctor Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="da-doctor"
                    list={doctorListId}
                    type="text"
                    required
                    maxLength={160}
                    placeholder="e.g. Dr. Mehta"
                    value={form.doctorName}
                    onChange={(e) => setForm((f) => ({ ...f, doctorName: e.target.value }))}
                    className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
                  />
                  <datalist id={doctorListId}>
                    {data.availableDoctors.map((doc) => (
                      <option key={doc} value={doc} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="da-state" className="text-xs font-medium">
                    State <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="da-state"
                    required
                    value={form.state}
                    onChange={(e) => {
                      const nextState = e.target.value as ActivityState;
                      setForm((f) => ({
                        ...f,
                        state: nextState,
                        city: nextState === 'Goa' ? '' : f.city,
                      }));
                    }}
                    className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
                  >
                    {ACTIVITY_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {form.state === 'Maharashtra' ? (
                  <div className="space-y-1.5">
                    <label htmlFor="da-city" className="text-xs font-medium">
                      City <span className="text-destructive">*</span>
                    </label>
                    <input
                      id="da-city"
                      list={regionListId}
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Type or select city (e.g. Pune, PCMC)"
                      value={form.city}
                      onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                      className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
                    />
                    <datalist id={regionListId}>
                      {citySuggestions.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium">City</span>
                    <div className="border-input bg-muted/40 text-muted-foreground flex h-10 w-full items-center rounded-lg border px-3 text-xs">
                      Not needed for Goa
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="da-designation" className="text-xs font-medium">
                    Designation <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="da-designation"
                    required
                    value={form.designation}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        designation: e.target.value as DoctorDesignation,
                      }))
                    }
                    className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
                  >
                    {DoctorDesignation.options.map((d) => (
                      <option key={d} value={d}>
                        {DOCTOR_DESIGNATION_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="da-amount" className="text-xs font-medium">
                    Amount (₹) <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="da-amount"
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="e.g. 2500"
                    value={form.amountRupees}
                    onChange={(e) => setForm((f) => ({ ...f, amountRupees: e.target.value }))}
                    className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 font-mono text-sm outline-none focus-visible:ring-2"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="da-date" className="text-xs font-medium">
                    Date of Activity (dd/mm/yyyy) <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="da-date"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    placeholder="dd/mm/yyyy"
                    value={form.activityDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, activityDate: maskDdMmYyyy(e.target.value) }))
                    }
                    className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-lg border px-3 font-mono text-sm outline-none focus-visible:ring-2"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="da-note" className="text-xs font-medium">
                  Note <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <textarea
                  id="da-note"
                  rows={3}
                  maxLength={2000}
                  placeholder="Details about the activity, purpose, attendees, or follow-up…"
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  className="border-input bg-background focus-visible:ring-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFormOpen(false);
                    setEditing(null);
                    setFormError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting ? 'Saving…' : editing ? 'Save changes' : 'Save activity'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Period & Filter Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="border-border/60 bg-secondary/40 inline-flex rounded-lg border p-0.5"
              role="group"
              aria-label="Analytics period"
            >
              {(
                [
                  { id: 'month', label: 'Month' },
                  { id: 'year', label: 'Year' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPeriod(tab.id);
                    setPage(1);
                    if (!isDoctorDetail) {
                      void fetchDashboard({ period: tab.id });
                    }
                  }}
                  aria-pressed={period === tab.id}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    period === tab.id
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {period !== 'all' ? (
              <select
                aria-label="Select year"
                value={year}
                onChange={(e) => {
                  const nextYear = Number(e.target.value);
                  setYear(nextYear);
                  setPage(1);
                  if (!isDoctorDetail) {
                    void fetchDashboard({ year: nextYear });
                  }
                }}
                className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            ) : null}

            {period === 'month' ? (
              <select
                aria-label="Select month"
                value={month}
                onChange={(e) => {
                  const nextMonth = Number(e.target.value);
                  setMonth(nextMonth);
                  setPage(1);
                  if (!isDoctorDetail) {
                    void fetchDashboard({ month: nextMonth });
                  }
                }}
                className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
              >
                {MONTH_NAMES.map((label, idx) => (
                  <option key={label} value={idx + 1}>
                    {label}
                  </option>
                ))}
              </select>
            ) : null}

            {!isDoctorDetail ? (
              <select
                aria-label="Filter by doctor"
                value={doctorFilter}
                onChange={(e) => {
                  setDoctorFilter(e.target.value);
                  setPage(1);
                }}
                className="border-input bg-background h-9 max-w-[200px] rounded-lg border px-2.5 text-xs font-medium outline-none"
              >
                <option value="">All doctors</option>
                {data.availableDoctors.map((doc) => (
                  <option key={doc} value={doc}>
                    {doc}
                  </option>
                ))}
              </select>
            ) : null}

            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => {
                const nextRegion = e.target.value;
                setRegionFilter(nextRegion);
                setPage(1);
                if (!isDoctorDetail) {
                  void fetchDashboard({ region: nextRegion });
                }
              }}
              className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
            >
              <option value="">All regions</option>
              {regionOptions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by designation"
              value={designationFilter}
              onChange={(e) => {
                const nextDes = e.target.value as DoctorDesignation | '';
                setDesignationFilter(nextDes);
                setPage(1);
                if (!isDoctorDetail) {
                  void fetchDashboard({ designation: nextDes });
                }
              }}
              className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
            >
              <option value="">All designations</option>
              {DoctorDesignation.options.map((d) => (
                <option key={d} value={d}>
                  {DOCTOR_DESIGNATION_LABELS[d]}
                </option>
              ))}
            </select>

            <div className="relative min-w-[180px] flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder={
                  isDoctorDetail
                    ? 'Search region, note, person…'
                    : 'Search doctor, region, note, person…'
                }
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="border-input bg-background placeholder:text-muted-foreground h-9 w-full rounded-lg border pe-3 ps-8 text-xs outline-none focus-visible:ring-2 focus-visible:ring-offset-0"
              />
            </div>

            {hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDoctorFilter('');
                  setRegionFilter('');
                  setDesignationFilter('');
                  setSearchInput('');
                  setAppliedSearch('');
                  setPage(1);
                  if (!isDoctorDetail) {
                    void fetchDashboard({ region: '', designation: '', q: '' });
                  }
                }}
              >
                Reset
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-4', loading && 'opacity-70')}>
        <AdminStatCard
          icon={IndianRupee}
          label={
            !isDoctorDetail && doctorFilter ? `Spend · ${doctorFilter}` : `Spend · ${periodHeading}`
          }
          value={formatINR(viewAnalytics.totalPaise)}
          hint={hasFilters ? 'Filtered total' : 'Period total'}
        />
        <AdminStatCard
          icon={Calendar}
          label="Activities"
          value={viewAnalytics.activityCount}
          hint={`${periodHeading}`}
        />
        {isDoctorDetail ? (
          <AdminStatCard
            icon={IndianRupee}
            label="Avg. / activity"
            value={formatINR(avgFilteredPaise)}
            hint="In selected view"
          />
        ) : (
          <AdminStatCard
            icon={Users}
            label="Unique doctors"
            value={viewAnalytics.uniqueDoctors}
            hint="In selected view"
          />
        )}
        <AdminStatCard
          icon={MapPin}
          label="Active regions"
          value={viewAnalytics.activeRegions}
          hint="In selected view"
        />
      </div>

      {/* Analytics Breakdown Cards */}
      <div className={cn('grid gap-5', isDoctorDetail ? 'lg:grid-cols-2' : 'lg:grid-cols-3')}>
        {!isDoctorDetail ? (
          <BreakdownCard
            icon={Users}
            title="By doctor"
            subtitle={`${viewAnalytics.uniqueDoctors} doctors · click to view details`}
            rows={viewAnalytics.byDoctor}
            emptyLabel="No DRx entries in this period."
            activeKey={doctorFilter ? normalizeDoctorKey(doctorFilter) : undefined}
            getHref={(label) => buildDoctorDetailHref(label)}
          />
        ) : null}
        <BreakdownCard
          icon={MapPin}
          title="By region"
          subtitle={`${viewAnalytics.activeRegions} regions`}
          rows={viewAnalytics.byRegion}
          emptyLabel="No regions recorded in this period."
        />
        <BreakdownCard
          icon={Stethoscope}
          title="By designation"
          subtitle="Ortho · Gynaec · GP · Physician · Others"
          rows={viewAnalytics.byDesignation}
          emptyLabel="No designation data yet."
        />
      </div>

      {/* Monthly Trend (Year / All Time) */}
      {period !== 'month' && viewAnalytics.monthlyTrend.length > 0 ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="p-5 pb-4">
              <h2 className="font-display text-base font-semibold tracking-tight">
                Monthly trend · {periodHeading}
                {doctorFilter ? ` · ${doctorFilter}` : ''}
              </h2>
              <p className="text-muted-foreground text-xs">Total DRx spend grouped by month.</p>
            </div>
            <div className="border-border/60 overflow-x-auto border-t">
              <table className="w-full min-w-[440px] text-sm">
                <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-2.5 text-start">Month</th>
                    <th className="px-4 py-2.5 text-end">Activities</th>
                    <th className="px-4 py-2.5 text-end">Spend</th>
                    <th className="px-5 py-2.5 text-end">Relative</th>
                  </tr>
                </thead>
                <tbody className="divide-border/50 divide-y">
                  {viewAnalytics.monthlyTrend.map((row) => {
                    const pct =
                      maxMonthlyPaise > 0
                        ? Math.max(3, Math.round((row.totalPaise / maxMonthlyPaise) * 100))
                        : 0;
                    return (
                      <tr key={row.month} className="hover:bg-accent/35 transition-colors">
                        <td className="px-5 py-2.5 font-medium">{formatYearMonth(row.month)}</td>
                        <td className="px-4 py-2.5 text-end font-mono tabular-nums">{row.count}</td>
                        <td className="px-4 py-2.5 text-end font-mono font-medium tabular-nums">
                          {formatINR(row.totalPaise)}
                        </td>
                        <td className="px-5 py-2.5">
                          <div className="flex justify-end">
                            <div className="bg-secondary h-1.5 w-28 overflow-hidden rounded-full">
                              <div
                                className="bg-primary h-full rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Activity Ledger Table */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight">
                Activity records
              </h2>
              <p className="text-muted-foreground text-xs tabular-nums">
                {sortedActivities.length} {sortedActivities.length === 1 ? 'record' : 'records'} in{' '}
                {periodHeading}
                {doctorFilter ? ` · ${doctorFilter}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Sort activity records"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as ActivitySortOption);
                  setPage(1);
                }}
                className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
              >
                <option value="date-desc">Date: Newest first</option>
                <option value="date-asc">Date: Oldest first</option>
                <option value="doctor-asc">Doctor: A – Z</option>
                <option value="doctor-desc">Doctor: Z – A</option>
                <option value="amount-desc">Amount: High – Low</option>
                <option value="amount-asc">Amount: Low – High</option>
              </select>

              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="border-input bg-background h-9 rounded-lg border px-2.5 text-xs font-medium outline-none"
              >
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>
          </div>

          {sortedActivities.length === 0 ? (
            <div className="border-border/60 border-t">
              <AdminEmptyState
                compact
                icon={Stethoscope}
                title="No DRx entries yet"
                description="Log an activity using the button above to start tracking spend and analytics."
              />
            </div>
          ) : (
            <>
              <div className="border-border/60 overflow-x-auto border-t">
                <table className="w-full min-w-[860px] text-sm">
                  <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 text-start">Date</th>
                      <th className="px-4 py-3 text-start">Doctor</th>
                      <th className="px-4 py-3 text-start">Region</th>
                      <th className="px-4 py-3 text-start">Designation</th>
                      <th className="px-4 py-3 text-end">Amount</th>
                      <th className="px-4 py-3 text-start">Note</th>
                      <th className="px-4 py-3 text-start">Filed / Edited by</th>
                      <th className="px-4 py-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border/50 divide-y">
                    {pagedActivities.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-accent/35 align-top transition-colors duration-150"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums">
                          {formatIsoDateToDdMmYyyy(row.activityDate)}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {isDoctorDetail ? (
                            row.doctorName
                          ) : (
                            <Link
                              href={buildDoctorDetailHref(row.doctorName)}
                              className="text-foreground hover:text-primary group inline-flex items-center gap-1 underline-offset-4 hover:underline"
                            >
                              <span>{row.doctorName}</span>
                              <ArrowUpRight
                                className="text-muted-foreground/60 group-hover:text-primary h-3.5 w-3.5 shrink-0 transition-colors"
                                aria-hidden="true"
                              />
                            </Link>
                          )}
                        </td>
                        <td className="text-muted-foreground px-4 py-3">{row.region}</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={designationBadgeVariant(row.designation)}
                            className="whitespace-nowrap text-[11px]"
                          >
                            {DOCTOR_DESIGNATION_LABELS[row.designation]}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-end font-mono font-medium tabular-nums">
                          {formatINR(row.amountPaise)}
                        </td>
                        <td className="text-muted-foreground max-w-[220px] px-4 py-3 text-xs leading-relaxed">
                          {row.note ? (
                            <p className="line-clamp-3 whitespace-pre-wrap">{row.note}</p>
                          ) : (
                            <span className="opacity-50">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium leading-tight">
                            Filed: {row.createdBy.fullName}
                          </p>
                          <p className="text-muted-foreground mt-0.5 text-[11px] tabular-nums">
                            {formatDateTimeIst(row.createdAt)}
                          </p>
                          {row.editCount > 0 ? (
                            <p className="text-muted-foreground mt-1 text-[11px]">
                              Edited by{' '}
                              <strong className="text-foreground">{row.updatedBy.fullName}</strong>{' '}
                              ({row.editCount}×)
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-end">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditForm(row)}
                              aria-label={`Edit activity for ${row.doctorName}`}
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void openHistory(row)}
                              aria-label={`View history for ${row.doctorName}`}
                              title="View audit history"
                            >
                              <History className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleDelete(row)}
                              aria-label={`Delete activity for ${row.doctorName}`}
                              title="Delete"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-border/60 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-xs">
                <p className="text-muted-foreground tabular-nums">
                  Showing {pageStartIdx + 1}–
                  {Math.min(pageStartIdx + pageSize, sortedActivities.length)} of{' '}
                  {sortedActivities.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </Button>
                  <span className="text-muted-foreground px-1 font-mono tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="ms-1 h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Audit History Modal */}
      {historyTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="da-history-title"
        >
          <button
            type="button"
            aria-label="Close audit history"
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setHistoryTarget(null)}
          />
          <Card className="relative z-10 max-h-[85dvh] w-full max-w-xl overflow-hidden shadow-xl">
            <CardContent className="flex max-h-[85dvh] flex-col p-0">
              <div className="border-border/60 flex items-start justify-between gap-3 border-b p-5">
                <div>
                  <h3
                    id="da-history-title"
                    className="font-display text-base font-semibold tracking-tight"
                  >
                    Audit history · {historyTarget.doctorName}
                  </h3>
                  <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
                    {formatIsoDateToDdMmYyyy(historyTarget.activityDate)} · {historyTarget.region} ·{' '}
                    {formatINR(historyTarget.amountPaise)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setHistoryTarget(null)}
                  aria-label="Close history"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {historyLoading ? (
                  <p className="text-muted-foreground text-sm">Loading history…</p>
                ) : historyError ? (
                  <AdminNotice tone="error" title="Could not load history">
                    {historyError}
                  </AdminNotice>
                ) : historyEntries.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No audit entries found.</p>
                ) : (
                  <ol className="space-y-4">
                    {historyEntries.map((entry) => (
                      <li
                        key={entry.id}
                        className="border-border/60 bg-secondary/25 rounded-xl border p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                entry.action === 'DELETED'
                                  ? 'destructive'
                                  : entry.action === 'UPDATED'
                                    ? 'warning'
                                    : 'success'
                              }
                              className="text-[10px]"
                            >
                              {entry.action}
                            </Badge>
                            <span className="font-semibold">{entry.actor.fullName}</span>
                          </div>
                          <span className="text-muted-foreground tabular-nums">
                            {formatDateTimeIst(entry.createdAt)}
                          </span>
                        </div>
                        {entry.changes.length > 0 ? (
                          <dl className="mt-3 space-y-1.5">
                            {entry.changes.map((chg, idx) => (
                              <div key={`${entry.id}-${idx}`} className="flex flex-wrap gap-1.5">
                                <dt className="text-muted-foreground font-medium">{chg.field}:</dt>
                                <dd className="min-w-0 break-words">
                                  {entry.action === 'UPDATED' ? (
                                    <>
                                      <span className="text-muted-foreground line-through">
                                        {chg.from ?? '—'}
                                      </span>{' '}
                                      → <span className="font-medium">{chg.to ?? '—'}</span>
                                    </>
                                  ) : (
                                    <span className="font-medium">{chg.to ?? chg.from ?? '—'}</span>
                                  )}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function BreakdownCard({
  icon: Icon,
  title,
  subtitle,
  rows,
  emptyLabel,
  activeKey,
  getHref,
}: {
  icon: typeof Users;
  title: string;
  subtitle: string;
  rows: DoctorActivitySummaryBucket[];
  emptyLabel: string;
  activeKey?: string;
  getHref?: (label: string) => string;
}): JSX.Element {
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardContent className="p-0">
        <div className="flex items-center gap-3 p-4 pb-3">
          <div className="bg-primary/12 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold tracking-tight">{title}</h2>
            <p className="text-muted-foreground text-[11px]">{subtitle}</p>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="text-muted-foreground border-border/60 border-t px-4 py-6 text-center text-xs">
            {emptyLabel}
          </p>
        ) : (
          <ul className="divide-border/50 border-border/60 max-h-[260px] divide-y overflow-y-auto border-t">
            {rows.map((row) => {
              const selected = activeKey !== undefined && row.key === activeKey;
              const href = getHref ? getHref(row.label) : null;
              const content = (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1 font-medium">
                      <span className="truncate">{row.label}</span>
                      {href ? (
                        <ArrowUpRight
                          className="text-muted-foreground/60 group-hover:text-primary h-3 w-3 shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums">
                      {formatINR(row.totalPaise)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="bg-secondary h-1.5 flex-1 overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{
                          width: `${row.totalPaise > 0 ? Math.max(4, Math.min(100, row.sharePercent)) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-muted-foreground shrink-0 font-mono text-[10px] tabular-nums">
                      {row.count}× · {row.sharePercent}%
                    </span>
                  </div>
                </>
              );

              return (
                <li
                  key={row.key}
                  className={cn(
                    'text-xs transition-colors',
                    selected && 'bg-primary/10',
                    !href && 'px-4 py-2.5',
                  )}
                >
                  {href ? (
                    <Link
                      href={href}
                      className="hover:bg-accent/40 group block w-full px-4 py-2.5 text-start transition-colors"
                    >
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
