import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Prisma } from '@parshlo/db';
import {
  DOCTOR_DESIGNATION_LABELS,
  DoctorDesignation,
  formatIsoDateToDdMmYyyy,
  isDoctorActivityManagerEmail,
  type CreateDoctorActivityInput,
  type DoctorActivityAccessMemberView,
  type DoctorActivityAccessStatusView,
  type DoctorActivityAnalyticsView,
  type DoctorActivityAuditView,
  type DoctorActivityChangeView,
  type DoctorActivityDashboardView,
  type DoctorActivityEligibleUserView,
  type DoctorActivityPeriod,
  type DoctorActivitySummaryBucket,
  type DoctorActivityView,
  type Role,
  type UpdateDoctorActivityInput,
} from '@parshlo/types';

import { PrismaService } from '../prisma/prisma.service.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const INTERNAL_ADMIN_ROLES: Role[] = ['ADMIN', 'SUPER_ADMIN', 'SALES_MANAGER'];

export interface ListDoctorActivityParams {
  period?: DoctorActivityPeriod;
  year?: number;
  month?: number;
  region?: string;
  designation?: DoctorDesignation;
  q?: string;
}

interface ActivityWithRelations {
  id: string;
  doctorName: string;
  region: string;
  designation: 'ORTHO' | 'GYNAEC' | 'GP' | 'OTHERS';
  amountPaise: bigint;
  activityDate: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  createdBy: { id: string; fullName: string; email: string };
  updatedBy: { id: string; fullName: string; email: string };
  _count: { audits: number };
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toUtcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

function currentIstYearMonth(): { year: number; month: number } {
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  return { year: ist.getUTCFullYear(), month: ist.getUTCMonth() + 1 };
}

function formatRupees(paise: bigint | number): string {
  const num = Number(paise) / 100;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function toBucketList(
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

function toView(row: ActivityWithRelations): DoctorActivityView {
  return {
    id: row.id,
    doctorName: row.doctorName,
    region: row.region,
    designation: row.designation,
    amountPaise: Number(row.amountPaise),
    activityDate: toIsoDate(row.activityDate),
    note: row.note,
    createdBy: {
      id: row.createdBy.id,
      fullName: row.createdBy.fullName,
      email: row.createdBy.email,
    },
    updatedBy: {
      id: row.updatedBy.id,
      fullName: row.updatedBy.fullName,
      email: row.updatedBy.email,
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    // Count only edits (excluding the initial CREATED audit entry).
    editCount: Math.max(0, row._count.audits - 1),
  };
}

function parseAuditChanges(raw: Prisma.JsonValue | null): DoctorActivityChangeView[] {
  if (!Array.isArray(raw)) return [];
  const out: DoctorActivityChangeView[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object' && !Array.isArray(item) && 'field' in item) {
      const rec = item as Record<string, unknown>;
      out.push({
        field: typeof rec.field === 'string' ? rec.field : 'field',
        from: typeof rec.from === 'string' ? rec.from : null,
        to: typeof rec.to === 'string' ? rec.to : null,
      });
    }
  }
  return out;
}

const ACTIVITY_INCLUDE = {
  createdBy: { select: { id: true, fullName: true, email: true } },
  updatedBy: { select: { id: true, fullName: true, email: true } },
  _count: { select: { audits: true } },
} satisfies Prisma.DoctorActivityInclude;

@Injectable()
export class DoctorActivityService {
  constructor(private readonly prisma: PrismaService) {}

  /** Non-throwing access probe used by the Admin sidebar to decide tab visibility. */
  async getAccessStatus(userId: string): Promise<DoctorActivityAccessStatusView> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        accountStatus: true,
        deletedAt: true,
        doctorActivityAccess: { select: { revokedAt: true } },
      },
    });

    if (!user || user.deletedAt !== null || user.accountStatus !== 'APPROVED') {
      return { canAccess: false, canManageAccess: false };
    }

    const isManager = isDoctorActivityManagerEmail(user.email);
    const hasActiveGrant =
      user.doctorActivityAccess !== null && user.doctorActivityAccess.revokedAt === null;

    return {
      canAccess: isManager || hasActiveGrant,
      canManageAccess: isManager,
    };
  }

  /**
   * Authoritative DB-backed access check. Returns whether the caller is also an
   * access manager (Hemant Botre or Parth Botre).
   */
  async assertAuthorized(
    userId: string,
  ): Promise<{ id: string; email: string; fullName: string; canManageAccess: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        accountStatus: true,
        deletedAt: true,
        doctorActivityAccess: { select: { revokedAt: true } },
      },
    });

    const isManager = Boolean(user && isDoctorActivityManagerEmail(user.email));
    const hasActiveGrant =
      user?.doctorActivityAccess !== null && user?.doctorActivityAccess?.revokedAt === null;

    if (
      !user ||
      user.deletedAt !== null ||
      user.accountStatus !== 'APPROVED' ||
      (!isManager && !hasActiveGrant)
    ) {
      throw new ForbiddenException({
        code: 'DOCTOR_ACTIVITY_FORBIDDEN',
        message: 'You do not have permission to access Doctor Activity.',
      });
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      canManageAccess: isManager,
    };
  }

  /** Strict check allowing only Parth Botre and Hemant Botre to manage access. */
  async assertManager(userId: string): Promise<{ id: string; email: string; fullName: string }> {
    const actor = await this.assertAuthorized(userId);
    if (!actor.canManageAccess) {
      throw new ForbiddenException({
        code: 'DOCTOR_ACTIVITY_MANAGER_ONLY',
        message: 'Only Parth Botre and Hemant Botre can manage Doctor Activity access.',
      });
    }
    return { id: actor.id, email: actor.email, fullName: actor.fullName };
  }

  private async loadAccessLists(): Promise<{
    accessMembers: DoctorActivityAccessMemberView[];
    eligibleUsers: DoctorActivityEligibleUserView[];
  }> {
    const internalUsers = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        accountStatus: 'APPROVED',
        roles: { hasSome: INTERNAL_ADMIN_ROLES },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        roles: true,
        doctorActivityAccess: {
          select: {
            grantedAt: true,
            revokedAt: true,
            grantedBy: { select: { fullName: true } },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    const accessMembers: DoctorActivityAccessMemberView[] = [];
    const eligibleUsers: DoctorActivityEligibleUserView[] = [];

    for (const u of internalUsers) {
      const isManager = isDoctorActivityManagerEmail(u.email);
      const hasActiveGrant =
        u.doctorActivityAccess !== null && u.doctorActivityAccess.revokedAt === null;

      if (isManager || hasActiveGrant) {
        accessMembers.push({
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          roles: u.roles as Role[],
          isManager,
          canRevoke: !isManager,
          grantedAt: u.doctorActivityAccess?.grantedAt.toISOString() ?? null,
          grantedByName: u.doctorActivityAccess?.grantedBy?.fullName ?? null,
        });
      } else {
        eligibleUsers.push({
          userId: u.id,
          fullName: u.fullName,
          email: u.email,
          roles: u.roles as Role[],
        });
      }
    }

    accessMembers.sort((a, b) => {
      if (a.isManager !== b.isManager) return a.isManager ? -1 : 1;
      return a.fullName.localeCompare(b.fullName);
    });

    return { accessMembers, eligibleUsers };
  }

  async grantAccess(
    managerUserId: string,
    targetUserId: string,
  ): Promise<{
    accessMembers: DoctorActivityAccessMemberView[];
    eligibleUsers: DoctorActivityEligibleUserView[];
  }> {
    await this.assertManager(managerUserId);

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, roles: true, accountStatus: true, deletedAt: true },
    });

    if (!target || target.deletedAt !== null || target.accountStatus !== 'APPROVED') {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Approved team member not found.',
      });
    }

    if (!target.roles.some((role) => INTERNAL_ADMIN_ROLES.includes(role as Role))) {
      throw new BadRequestException({
        code: 'INVALID_TARGET_ROLE',
        message: 'Doctor Activity access can only be granted to internal team members.',
      });
    }

    await this.prisma.doctorActivityAccess.upsert({
      where: { userId: target.id },
      create: {
        userId: target.id,
        grantedById: managerUserId,
        grantedAt: new Date(),
        revokedAt: null,
        revokedById: null,
      },
      update: {
        grantedById: managerUserId,
        grantedAt: new Date(),
        revokedAt: null,
        revokedById: null,
      },
    });

    return this.loadAccessLists();
  }

  async revokeAccess(
    managerUserId: string,
    targetUserId: string,
  ): Promise<{
    accessMembers: DoctorActivityAccessMemberView[];
    eligibleUsers: DoctorActivityEligibleUserView[];
  }> {
    await this.assertManager(managerUserId);

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, deletedAt: true },
    });

    if (!target || target.deletedAt !== null) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Team member not found.',
      });
    }

    if (isDoctorActivityManagerEmail(target.email)) {
      throw new BadRequestException({
        code: 'CANNOT_REVOKE_MANAGER',
        message: 'Parth Botre and Hemant Botre cannot be removed from Doctor Activity access.',
      });
    }

    await this.prisma.doctorActivityAccess.upsert({
      where: { userId: target.id },
      create: {
        userId: target.id,
        grantedById: managerUserId,
        grantedAt: new Date(),
        revokedAt: new Date(),
        revokedById: managerUserId,
      },
      update: {
        revokedAt: new Date(),
        revokedById: managerUserId,
      },
    });

    return this.loadAccessLists();
  }

  async getDashboard(
    actorUserId: string,
    params: ListDoctorActivityParams = {},
  ): Promise<DoctorActivityDashboardView> {
    const actor = await this.assertAuthorized(actorUserId);

    const period: DoctorActivityPeriod = params.period ?? 'month';
    const istNow = currentIstYearMonth();
    const selectedYear = period === 'all' ? null : (params.year ?? istNow.year);
    const selectedMonth = period === 'month' ? (params.month ?? istNow.month) : null;

    const allRows = (await this.prisma.doctorActivity.findMany({
      where: { deletedAt: null },
      include: ACTIVITY_INCLUDE,
      orderBy: [{ activityDate: 'desc' }, { createdAt: 'desc' }],
    })) as ActivityWithRelations[];

    const regionSet = new Map<string, string>();
    const doctorSet = new Map<string, string>();
    const yearSet = new Set<number>([istNow.year]);

    let thisMonthPaise = 0;
    let thisYearPaise = 0;
    let allTimePaise = 0;

    for (const row of allRows) {
      const iso = toIsoDate(row.activityDate);
      const y = Number(iso.slice(0, 4));
      const m = Number(iso.slice(5, 7));
      const paise = Number(row.amountPaise);

      yearSet.add(y);
      if (!regionSet.has(normalizeKey(row.region))) {
        regionSet.set(normalizeKey(row.region), row.region.trim());
      }
      if (!doctorSet.has(normalizeKey(row.doctorName))) {
        doctorSet.set(normalizeKey(row.doctorName), row.doctorName.trim());
      }

      allTimePaise += paise;
      if (y === istNow.year) {
        thisYearPaise += paise;
        if (m === istNow.month) {
          thisMonthPaise += paise;
        }
      }
    }

    const regionFilter = params.region ? normalizeKey(params.region) : '';
    const queryFilter = params.q ? params.q.trim().toLowerCase() : '';

    const filteredRows = allRows.filter((row) => {
      const iso = toIsoDate(row.activityDate);
      const y = Number(iso.slice(0, 4));
      const m = Number(iso.slice(5, 7));

      if (period === 'month' && (y !== selectedYear || m !== selectedMonth)) {
        return false;
      }
      if (period === 'year' && y !== selectedYear) {
        return false;
      }
      if (params.designation && row.designation !== params.designation) {
        return false;
      }
      if (regionFilter && normalizeKey(row.region) !== regionFilter) {
        return false;
      }
      if (queryFilter) {
        const haystack =
          `${row.doctorName} ${row.region} ${DOCTOR_DESIGNATION_LABELS[row.designation]} ${row.note ?? ''} ${row.createdBy.fullName} ${row.updatedBy.fullName}`.toLowerCase();
        if (!haystack.includes(queryFilter)) {
          return false;
        }
      }
      return true;
    });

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

    let filteredTotalPaise = 0;

    for (const row of filteredRows) {
      const paise = Number(row.amountPaise);
      filteredTotalPaise += paise;

      const docKey = normalizeKey(row.doctorName);
      const existingDoc = doctorBuckets.get(docKey);
      if (existingDoc) {
        existingDoc.count += 1;
        existingDoc.totalPaise += paise;
      } else {
        doctorBuckets.set(docKey, { label: row.doctorName.trim(), count: 1, totalPaise: paise });
      }

      const regKey = normalizeKey(row.region);
      const existingReg = regionBuckets.get(regKey);
      if (existingReg) {
        existingReg.count += 1;
        existingReg.totalPaise += paise;
      } else {
        regionBuckets.set(regKey, { label: row.region.trim(), count: 1, totalPaise: paise });
      }

      const desBucket = designationBuckets.get(row.designation);
      if (desBucket) {
        desBucket.count += 1;
        desBucket.totalPaise += paise;
      }

      const ym = toIsoDate(row.activityDate).slice(0, 7);
      const existingMonth = monthlyMap.get(ym);
      if (existingMonth) {
        existingMonth.count += 1;
        existingMonth.totalPaise += paise;
      } else {
        monthlyMap.set(ym, { count: 1, totalPaise: paise });
      }
    }

    const monthlyTrend = Array.from(monthlyMap.entries())
      .map(([month, item]) => ({ month, count: item.count, totalPaise: item.totalPaise }))
      .sort((a, b) => a.month.localeCompare(b.month));

    const byDesignation = DoctorDesignation.options.map((d) => {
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
        sharePercent:
          filteredTotalPaise > 0
            ? Math.round((item.totalPaise / filteredTotalPaise) * 1000) / 10
            : 0,
      };
    });

    const analytics: DoctorActivityAnalyticsView = {
      period,
      year: selectedYear,
      month: selectedMonth,
      totalPaise: filteredTotalPaise,
      activityCount: filteredRows.length,
      uniqueDoctors: doctorBuckets.size,
      activeRegions: regionBuckets.size,
      thisMonthPaise,
      thisYearPaise,
      allTimePaise,
      byDoctor: toBucketList(doctorBuckets, filteredTotalPaise),
      byRegion: toBucketList(regionBuckets, filteredTotalPaise),
      byDesignation,
      monthlyTrend,
    };

    const accessLists = actor.canManageAccess
      ? await this.loadAccessLists()
      : { accessMembers: [], eligibleUsers: [] };

    return {
      activities: filteredRows.map(toView),
      analytics,
      availableRegions: Array.from(regionSet.values()).sort((a, b) => a.localeCompare(b)),
      availableDoctors: Array.from(doctorSet.values()).sort((a, b) => a.localeCompare(b)),
      availableYears: Array.from(yearSet.values()).sort((a, b) => b - a),
      canManageAccess: actor.canManageAccess,
      accessMembers: accessLists.accessMembers,
      eligibleUsers: accessLists.eligibleUsers,
    };
  }

  async create(actorUserId: string, input: CreateDoctorActivityInput): Promise<DoctorActivityView> {
    await this.assertAuthorized(actorUserId);
    const cleanedNote = input.note?.trim() ? input.note.trim() : null;

    const created = await this.prisma.$transaction(async (tx) => {
      const row = (await tx.doctorActivity.create({
        data: {
          doctorName: input.doctorName.trim(),
          region: input.region.trim(),
          designation: input.designation,
          amountPaise: BigInt(input.amountPaise),
          activityDate: toUtcDate(input.activityDate),
          note: cleanedNote,
          createdById: actorUserId,
          updatedById: actorUserId,
        },
        include: ACTIVITY_INCLUDE,
      })) as ActivityWithRelations;

      const initialChanges: DoctorActivityChangeView[] = [
        { field: 'Doctor', from: null, to: row.doctorName },
        { field: 'Region', from: null, to: row.region },
        { field: 'Designation', from: null, to: DOCTOR_DESIGNATION_LABELS[row.designation] },
        { field: 'Amount', from: null, to: formatRupees(row.amountPaise) },
        { field: 'Date', from: null, to: formatIsoDateToDdMmYyyy(input.activityDate) },
        ...(cleanedNote ? [{ field: 'Note', from: null, to: cleanedNote }] : []),
      ];

      await tx.doctorActivityAudit.create({
        data: {
          activityId: row.id,
          actorId: actorUserId,
          action: 'CREATED',
          changes: initialChanges as unknown as Prisma.InputJsonValue,
        },
      });

      return { ...row, _count: { audits: 1 } };
    });

    return toView(created);
  }

  async update(
    actorUserId: string,
    id: string,
    input: UpdateDoctorActivityInput,
  ): Promise<DoctorActivityView> {
    await this.assertAuthorized(actorUserId);

    const existing = (await this.prisma.doctorActivity.findFirst({
      where: { id, deletedAt: null },
      include: ACTIVITY_INCLUDE,
    })) as ActivityWithRelations | null;

    if (!existing) {
      throw new NotFoundException({
        code: 'DOCTOR_ACTIVITY_NOT_FOUND',
        message: 'Doctor activity record not found.',
      });
    }

    const nextDoctor =
      input.doctorName !== undefined ? input.doctorName.trim() : existing.doctorName;
    const nextRegion = input.region !== undefined ? input.region.trim() : existing.region;
    const nextDesignation = input.designation ?? existing.designation;
    const nextAmountPaise =
      input.amountPaise !== undefined ? BigInt(input.amountPaise) : existing.amountPaise;
    const nextDateIso = input.activityDate ?? toIsoDate(existing.activityDate);
    const nextNote =
      input.note !== undefined ? (input.note?.trim() ? input.note.trim() : null) : existing.note;

    const changes: DoctorActivityChangeView[] = [];
    if (nextDoctor !== existing.doctorName) {
      changes.push({ field: 'Doctor', from: existing.doctorName, to: nextDoctor });
    }
    if (nextRegion !== existing.region) {
      changes.push({ field: 'Region', from: existing.region, to: nextRegion });
    }
    if (nextDesignation !== existing.designation) {
      changes.push({
        field: 'Designation',
        from: DOCTOR_DESIGNATION_LABELS[existing.designation],
        to: DOCTOR_DESIGNATION_LABELS[nextDesignation],
      });
    }
    if (nextAmountPaise !== existing.amountPaise) {
      changes.push({
        field: 'Amount',
        from: formatRupees(existing.amountPaise),
        to: formatRupees(nextAmountPaise),
      });
    }
    const existingDateIso = toIsoDate(existing.activityDate);
    if (nextDateIso !== existingDateIso) {
      changes.push({
        field: 'Date',
        from: formatIsoDateToDdMmYyyy(existingDateIso),
        to: formatIsoDateToDdMmYyyy(nextDateIso),
      });
    }
    if (nextNote !== existing.note) {
      changes.push({ field: 'Note', from: existing.note, to: nextNote });
    }

    if (changes.length === 0) {
      return toView(existing);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = (await tx.doctorActivity.update({
        where: { id },
        data: {
          doctorName: nextDoctor,
          region: nextRegion,
          designation: nextDesignation,
          amountPaise: nextAmountPaise,
          activityDate: toUtcDate(nextDateIso),
          note: nextNote,
          updatedById: actorUserId,
        },
        include: ACTIVITY_INCLUDE,
      })) as ActivityWithRelations;

      await tx.doctorActivityAudit.create({
        data: {
          activityId: id,
          actorId: actorUserId,
          action: 'UPDATED',
          changes: changes as unknown as Prisma.InputJsonValue,
        },
      });

      return { ...row, _count: { audits: row._count.audits + 1 } };
    });

    return toView(updated);
  }

  async softDelete(actorUserId: string, id: string): Promise<void> {
    await this.assertAuthorized(actorUserId);

    const existing = await this.prisma.doctorActivity.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, doctorName: true, region: true, amountPaise: true, activityDate: true },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'DOCTOR_ACTIVITY_NOT_FOUND',
        message: 'Doctor activity record not found.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.doctorActivity.update({
        where: { id },
        data: { deletedAt: new Date(), updatedById: actorUserId },
      });

      await tx.doctorActivityAudit.create({
        data: {
          activityId: id,
          actorId: actorUserId,
          action: 'DELETED',
          changes: [
            { field: 'Doctor', from: existing.doctorName, to: null },
            { field: 'Region', from: existing.region, to: null },
            { field: 'Amount', from: formatRupees(existing.amountPaise), to: null },
            {
              field: 'Date',
              from: formatIsoDateToDdMmYyyy(toIsoDate(existing.activityDate)),
              to: null,
            },
          ] as unknown as Prisma.InputJsonValue,
        },
      });
    });
  }

  async getHistory(actorUserId: string, id: string): Promise<DoctorActivityAuditView[]> {
    await this.assertAuthorized(actorUserId);

    const exists = await this.prisma.doctorActivity.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException({
        code: 'DOCTOR_ACTIVITY_NOT_FOUND',
        message: 'Doctor activity record not found.',
      });
    }

    const logs = await this.prisma.doctorActivityAudit.findMany({
      where: { activityId: id },
      include: { actor: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return logs.map((log) => ({
      id: log.id,
      activityId: log.activityId,
      action: log.action,
      actor: {
        id: log.actor.id,
        fullName: log.actor.fullName,
        email: log.actor.email,
      },
      changes: parseAuditChanges(log.changes),
      createdAt: log.createdAt.toISOString(),
    }));
  }
}
