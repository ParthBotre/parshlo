import { Lock } from 'lucide-react';
import { type Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { DoctorActivityPanel } from '@/components/admin/doctor-activity-panel';
import { Badge } from '@/components/ui/badge';
import { getDoctorActivityDashboard } from '@/lib/api/doctor-activity';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Doctor Activity',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function DoctorActivityPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in?next=/admin/doctor-activity');
  }

  let initialData: Awaited<ReturnType<typeof getDoctorActivityDashboard>> | null = null;
  let error: string | null = null;
  let forbidden = false;

  try {
    initialData = await getDoctorActivityDashboard(session.accessToken, { period: 'month' });
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 403) {
        forbidden = true;
      } else {
        error = err.problem.detail ?? err.problem.title;
      }
    } else {
      throw err;
    }
  }

  if (forbidden) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Restricted"
          title="Doctor Activity"
          description="Private activity log and spend analytics."
        />
        <AdminNotice tone="warning" title="Access restricted">
          Only authorized team members can view or edit Doctor Activity records. Contact Parth Botre
          or Hemant Botre to request access.
        </AdminNotice>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Private Tracker"
        title="Doctor Activity"
        description="Log doctor activities, track spend by doctor, region, and designation, with full edit history."
        badge={
          <Badge variant="secondary" className="gap-1 text-[11px] font-semibold">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private · access managed by owners
          </Badge>
        }
      />

      {error ? (
        <AdminNotice tone="error" title="Could not load Doctor Activity">
          {error}
        </AdminNotice>
      ) : initialData ? (
        <DoctorActivityPanel initialData={initialData} />
      ) : null}
    </div>
  );
}
