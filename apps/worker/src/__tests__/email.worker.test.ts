import { describe, expect, it, vi } from 'vitest';

import { createEmailWorker } from '../workers/email.worker.js';

import type { PrismaClient } from '@parshlo/db';
import type { Redis } from 'ioredis';

const harness = vi.hoisted(() => ({
  processor: null as null | ((job: { id: string; data: unknown }) => Promise<void>),
  options: null as null | { concurrency: number; limiter?: { max: number; duration: number } },
  rateLimit: vi.fn((_duration: number) => Promise.resolve()),
}));

vi.mock('bullmq', () => ({
  Worker: class {
    constructor(
      _queue: string,
      processor: (job: { id: string; data: unknown }) => Promise<void>,
      options: { concurrency: number; limiter?: { max: number; duration: number } },
    ) {
      harness.processor = processor;
      harness.options = options;
    }

    static RateLimitError() {
      return new Error('rate limited');
    }

    rateLimit(duration: number) {
      return harness.rateLimit(duration);
    }
  },
}));

vi.mock('@parshlo/logger', () => ({
  logger: { child: () => ({ warn: vi.fn(), info: vi.fn() }) },
}));

vi.mock('../config.js', () => ({
  config: {
    EMAIL_TRANSPORT: 'resend',
    EMAIL_FROM: 'Parshlo <test@example.com>',
    RESEND_DAILY_LIMIT: 100,
    WORKER_CONCURRENCY_EMAIL: 10,
  },
}));

const job = {
  id: 'email-1',
  data: { kind: 'ORDER_STATUS_CHANGED', to: 'buyer@example.com', data: {} },
};

describe('Resend email worker', () => {
  it('caps the queue at 100 jobs per 24 hours and sends one at a time', () => {
    createEmailWorker({
      connection: {} as Redis,
      prisma: {} as PrismaClient,
      transport: { send: vi.fn() },
    });

    expect(harness.options).toMatchObject({
      concurrency: 1,
      limiter: { max: 100, duration: 24 * 60 * 60 * 1000 },
    });
  });

  it('returns quota-rejected email to the queue without logging it as sent', async () => {
    harness.rateLimit.mockClear();
    const createLog = vi.fn();
    createEmailWorker({
      connection: {} as Redis,
      prisma: { notificationLog: { create: createLog } } as unknown as PrismaClient,
      transport: {
        send: vi
          .fn()
          .mockRejectedValue(
            new Error('Resend error: You have reached your daily email sending quota.'),
          ),
      },
    });

    await expect(harness.processor?.(job)).rejects.toThrow('rate limited');
    expect(harness.rateLimit).toHaveBeenCalledWith(24 * 60 * 60 * 1000);
    expect(createLog).not.toHaveBeenCalled();
  });
});
