import { type Metadata } from 'next';
import { redirect } from 'next/navigation';

import LogisticsPageClient from './logistics-client';

import { AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import {
  listCourierPartners,
  listLogisticsConsignments,
  listLogisticsStatements,
} from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Finance · Logistics',
  robots: { index: false, follow: false },
};

export default async function LogisticsPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) redirect('/auth/sign-in?next=/admin/finance/logistics');
  const canManageLogistics = session.user.roles.some(
    (role) => role === 'ADMIN' || role === 'SUPER_ADMIN',
  );

  const opts = { next: { revalidate: 0 } } as const;

  try {
    const [couriers, consignments, statements] = await Promise.all([
      listCourierPartners(session.accessToken, opts),
      listLogisticsConsignments(session.accessToken, opts),
      listLogisticsStatements(session.accessToken, opts),
    ]);

    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Finance & Ops"
          title="Logistics"
          description="Track courier partners, consignments, dockets, and monthly statement reconciliation."
        />
        <LogisticsPageClient
          accessToken={session.accessToken}
          couriers={couriers}
          consignments={consignments}
          statements={statements}
          canManageLogistics={canManageLogistics}
        />
      </div>
    );
  } catch (err) {
    const msg =
      err instanceof ApiError
        ? (err.problem.detail ?? err.message)
        : 'Could not load logistics data.';
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Finance & Ops"
          title="Logistics"
          description="Track courier partners, consignments, dockets, and monthly statement reconciliation."
        />
        <AdminNotice tone="error" title="Could not load logistics data">
          {msg}
        </AdminNotice>
      </div>
    );
  }
}
