import { BadgeCheck } from 'lucide-react';
import { type Metadata } from 'next';

import { AdminEmptyState, AdminPageHeader } from '@/components/admin/admin-ui';
import { KycApplicationCard } from '@/components/admin/kyc-application-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { listPendingKyc } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';
import { formatDateTimeIst } from '@/lib/format-datetime';

export const metadata: Metadata = {
  title: 'KYC Queue',
  robots: { index: false, follow: false },
};

export default async function KycQueuePage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }

  let queue: Awaited<ReturnType<typeof listPendingKyc>> = [];
  try {
    queue = await listPendingKyc(session.accessToken, { next: { revalidate: 0 } });
  } catch (err) {
    if (!(err instanceof ApiError)) {
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sales & Orders"
        title="KYC Queue"
        description="Review submitted business credentials before approving B2B ordering access."
        badge={
          <Badge variant={queue.length > 0 ? 'warning' : 'success'} className="tabular-nums">
            {queue.length} pending
          </Badge>
        }
      />

      {queue.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <AdminEmptyState
              icon={BadgeCheck}
              title="KYC queue is all clear"
              description="No buyer applications are waiting for review right now."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {queue.map((application) => (
            <KycApplicationCard
              key={application.id}
              application={{
                ...application,
                submittedAtLabel: formatDateTimeIst(application.submittedAt),
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
