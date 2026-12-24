import { type Metadata } from 'next';

import { AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { HolidayManagement } from '@/components/admin/holiday-management';
import { getLeaveDashboard } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Holidays',
  robots: { index: false, follow: false },
};

export default async function HolidaysPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) return <></>;

  let dashboard: Awaited<ReturnType<typeof getLeaveDashboard>> | null = null;
  let error: string | null = null;

  try {
    dashboard = await getLeaveDashboard(session.accessToken, { next: { revalidate: 0 } });
  } catch (err) {
    if (err instanceof ApiError) {
      error = err.problem.detail ?? err.problem.title;
    } else {
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Team & HR"
        title="Holidays"
        description="Apply for leave, review approvals, and maintain the company holiday calendar."
      />

      {error ? (
        <AdminNotice tone="error" title="Could not load holidays">
          {error}
        </AdminNotice>
      ) : dashboard ? (
        <HolidayManagement dashboard={dashboard} />
      ) : null}
    </div>
  );
}
