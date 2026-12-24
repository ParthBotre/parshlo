import { type PrismaClient } from '@parshlo/db';
import { logger } from '@parshlo/logger';
import { QUEUE_EMAIL, SendEmailJob } from '@parshlo/queue';
import { Worker } from 'bullmq';
import { type Redis } from 'ioredis';

import { config } from '../config.js';
import {
  type KycDecisionData,
  type HrDocumentReadyData,
  type LeaveRequestData,
  type OrderPlacedAdminData,
  type OrderPlacedBuyerData,
  renderKycApproved,
  renderKycRejected,
  renderHrDocumentReady,
  renderLeaveRequestCreated,
  renderLeaveRequestReviewed,
  renderOrderPlacedAdmin,
  renderOrderPlacedBuyer,
} from '../email/templates.js';
import { createEmailTransport, type EmailTransport } from '../email/transport.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESEND_SEND_SPACING_MS = 150;

function senderForKind(kind: SendEmailJob['kind']): string {
  if (kind.startsWith('ORDER_')) {
    return config.EMAIL_FROM_ORDERS ?? config.EMAIL_FROM_DEFAULT ?? config.EMAIL_FROM;
  }
  if (kind.startsWith('LEAVE_REQUEST_')) {
    return config.EMAIL_FROM_HOLIDAYS ?? config.EMAIL_FROM_DEFAULT ?? config.EMAIL_FROM;
  }
  return config.EMAIL_FROM_DEFAULT ?? config.EMAIL_FROM;
}

export function createEmailWorker({
  connection,
  prisma,
  transport,
}: {
  connection: Redis;
  prisma: PrismaClient;
  transport?: EmailTransport;
}): Worker {
  const send = transport ?? createEmailTransport();

  const worker = new Worker(
    QUEUE_EMAIL,
    async (job) => {
      const data = SendEmailJob.parse(job.data);
      const log = logger.child({ queue: QUEUE_EMAIL, jobId: job.id, kind: data.kind });

      const rendered = (() => {
        switch (data.kind) {
          case 'ORDER_PLACED_BUYER':
            return renderOrderPlacedBuyer(data.data as unknown as OrderPlacedBuyerData);
          case 'ORDER_PLACED_ADMIN':
            return renderOrderPlacedAdmin(data.data as unknown as OrderPlacedAdminData);
          case 'KYC_APPROVED':
            return renderKycApproved(data.data as unknown as KycDecisionData);
          case 'KYC_REJECTED':
            return renderKycRejected(data.data as unknown as KycDecisionData);
          case 'ORDER_STATUS_CHANGED':
            return {
              subject: data.subjectOverride ?? 'Order status updated',
              html: `<p>${JSON.stringify(data.data)}</p>`,
              text: JSON.stringify(data.data),
            };
          case 'LEAVE_REQUEST_CREATED':
            return renderLeaveRequestCreated(data.data as unknown as LeaveRequestData);
          case 'LEAVE_REQUEST_APPROVED':
          case 'LEAVE_REQUEST_REJECTED':
            return renderLeaveRequestReviewed(data.data as unknown as LeaveRequestData);
          case 'HR_DOCUMENT_READY':
            return renderHrDocumentReady(data.data as unknown as HrDocumentReadyData);
          default:
            return {
              subject: data.subjectOverride ?? 'Parshlo notification',
              html: `<p>${JSON.stringify(data.data)}</p>`,
              text: JSON.stringify(data.data),
            };
        }
      })();

      if (config.EMAIL_TRANSPORT === 'resend') {
        await new Promise((resolve) => setTimeout(resolve, RESEND_SEND_SPACING_MS));
      }

      try {
        await send.send({
          to: data.to,
          cc: data.cc,
          bcc: data.bcc,
          from: senderForKind(data.kind),
          replyTo: data.replyTo ?? config.EMAIL_REPLY_TO,
          subject: data.subjectOverride ?? rendered.subject,
          html: rendered.html,
          text: rendered.text,
          attachments: data.attachments,
        });
      } catch (error) {
        if (
          config.EMAIL_TRANSPORT === 'resend' &&
          error instanceof Error &&
          /daily email sending quota/i.test(error.message)
        ) {
          await worker.rateLimit(DAY_MS);
          log.warn('Resend daily quota reached; email remains queued');
          throw Worker.RateLimitError();
        }
        throw error;
      }

      // Write to NotificationLog if available (best-effort, never fails the job).
      try {
        await prisma.notificationLog.create({
          data: {
            channel: 'EMAIL',
            kind: data.kind,
            recipient: Array.isArray(data.to) ? data.to.join(',') : data.to,
            status: 'SENT',
            metadata: { ...data.data, cc: data.cc ?? [], bcc: data.bcc ?? [] },
          },
        });
      } catch (err) {
        log.warn({ err }, 'NotificationLog write failed');
      }

      log.info('email sent');
    },
    {
      connection,
      concurrency: config.EMAIL_TRANSPORT === 'resend' ? 1 : config.WORKER_CONCURRENCY_EMAIL,
      limiter:
        config.EMAIL_TRANSPORT === 'resend'
          ? { max: config.RESEND_DAILY_LIMIT, duration: DAY_MS }
          : undefined,
    },
  );

  return worker;
}
