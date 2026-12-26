import { ForbiddenException } from '@nestjs/common';

import { type PrismaService } from '../prisma/prisma.service.js';

import { DoctorActivityService } from './doctor-activity.service.js';

function makePrisma(overrides: Record<string, unknown> = {}): PrismaService {
  return {
    user: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'u-parth',
        email: 'parthbotre.51@gmail.com',
        fullName: 'Parth Botre',
        accountStatus: 'APPROVED',
        deletedAt: null,
      }),
    },
    doctorActivity: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
    },
    doctorActivityAudit: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn(prismaMockRef.current),
    ),
    ...overrides,
  } as unknown as PrismaService;
}

const prismaMockRef: { current: PrismaService | null } = { current: null };

describe('DoctorActivityService', () => {
  it('blocks non-allowlisted users even if approved', async () => {
    const prisma = makePrisma({
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u-other',
          email: 'other-admin@parshlo.com',
          fullName: 'Other Admin',
          accountStatus: 'APPROVED',
          deletedAt: null,
        }),
      },
    });
    const service = new DoctorActivityService(prisma);

    await expect(service.getDashboard('u-other')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('blocks allowlisted emails if account is suspended or deleted', async () => {
    const prisma = makePrisma({
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u-parth',
          email: 'parthbotre.51@gmail.com',
          fullName: 'Parth Botre',
          accountStatus: 'SUSPENDED',
          deletedAt: null,
        }),
      },
    });
    const service = new DoctorActivityService(prisma);

    await expect(service.getDashboard('u-parth')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('aggregates analytics across doctor, region, designation, and all-time totals', async () => {
    const actor = { id: 'u-parth', fullName: 'Parth Botre', email: 'parthbotre.51@gmail.com' };
    const prisma = makePrisma({
      doctorActivity: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'a1',
            doctorName: 'Dr. Mehta',
            region: 'Pune',
            designation: 'ORTHO',
            amountPaise: 500000n,
            activityDate: new Date('2026-12-20T00:00:00.000Z'),
            note: 'CME',
            createdAt: new Date('2026-12-20T10:00:00.000Z'),
            updatedAt: new Date('2026-12-20T10:00:00.000Z'),
            deletedAt: null,
            createdBy: actor,
            updatedBy: actor,
            _count: { audits: 1 },
          },
          {
            id: 'a2',
            doctorName: 'dr. mehta',
            region: 'pune',
            designation: 'GYNAEC',
            amountPaise: 300000n,
            activityDate: new Date('2026-11-10T00:00:00.000Z'),
            note: null,
            createdAt: new Date('2026-11-10T10:00:00.000Z'),
            updatedAt: new Date('2026-11-10T10:00:00.000Z'),
            deletedAt: null,
            createdBy: actor,
            updatedBy: actor,
            _count: { audits: 2 },
          },
        ]),
      },
    });
    const service = new DoctorActivityService(prisma);
    const result = await service.getDashboard('u-parth', { period: 'all' });

    expect(result.analytics.totalPaise).toBe(800000);
    expect(result.analytics.activityCount).toBe(2);
    expect(result.analytics.uniqueDoctors).toBe(1);
    expect(result.analytics.activeRegions).toBe(1);
    expect(result.analytics.byDoctor[0]).toMatchObject({ count: 2, totalPaise: 800000 });
    expect(result.analytics.byDesignation.find((b) => b.key === 'ORTHO')?.totalPaise).toBe(500000);
    expect(result.analytics.byDesignation.find((b) => b.key === 'GYNAEC')?.totalPaise).toBe(300000);
    expect(result.activities[1]?.editCount).toBe(1);
  });

  it('writes CREATED audit record when creating an activity', async () => {
    const auditCreate = jest.fn().mockResolvedValue({});
    const actor = { id: 'u-parth', fullName: 'Parth Botre', email: 'parthbotre.51@gmail.com' };
    const prisma = makePrisma({
      doctorActivity: {
        create: jest.fn().mockResolvedValue({
          id: 'new-1',
          doctorName: 'Dr. Shah',
          region: 'Nashik',
          designation: 'GP',
          amountPaise: 150000n,
          activityDate: new Date('2026-12-26T00:00:00.000Z'),
          note: 'Lunch meeting',
          createdAt: new Date('2026-12-26T08:00:00.000Z'),
          updatedAt: new Date('2026-12-26T08:00:00.000Z'),
          deletedAt: null,
          createdBy: actor,
          updatedBy: actor,
          _count: { audits: 1 },
        }),
      },
      doctorActivityAudit: { create: auditCreate },
    });
    prismaMockRef.current = prisma;

    const service = new DoctorActivityService(prisma);
    const created = await service.create('u-parth', {
      doctorName: 'Dr. Shah',
      region: 'Nashik',
      designation: 'GP',
      amountPaise: 150000,
      activityDate: '2026-12-26',
      note: 'Lunch meeting',
    });

    expect(created.id).toBe('new-1');
    expect(created.amountPaise).toBe(150000);
    expect(auditCreate).toHaveBeenCalledTimes(1);
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'CREATED', actorId: 'u-parth' }),
      }),
    );
  });
});
