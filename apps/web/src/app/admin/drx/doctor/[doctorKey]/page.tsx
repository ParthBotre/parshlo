import { DOCTOR_DESIGNATION_LABELS } from '@parshlo/types';
import { Lock, Stethoscope } from 'lucide-react';
import { type Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AdminEmptyState, AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { DoctorActivityPanel } from '@/components/admin/doctor-activity-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getDoctorActivityDashboard } from '@/lib/api/doctor-activity';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';
import { normalizeDoctorKey, safeDecodeDoctorKey } from '@/lib/drx-utils';

export const metadata: Metadata = {
  title: 'Admin · DRx Doctor Details',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: Promise<{ doctorKey: string }>;
}

export default async function DrxDoctorDetailPage({ params }: PageProps): Promise<JSX.Element> {
  const { doctorKey: rawDoctorKey } = await params;
  const doctorKey = safeDecodeDoctorKey(rawDoctorKey);

  const session = await getSession();
  if (!session) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/admin/drx/doctor/${rawDoctorKey}`)}`);
  }

  let initialData: Awaited<ReturnType<typeof getDoctorActivityDashboard>> | null = null;
  let error: string | null = null;
  let forbidden = false;

  try {
    initialData = await getDoctorActivityDashboard(session.accessToken, { period: 'all' });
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
          backHref="/admin/drx"
          backLabel="Back to DRx"
          eyebrow="Restricted"
          title="DRx · Doctor Details"
          description="Private activity log and spend analytics."
        />
        <AdminNotice tone="warning" title="Access restricted">
          Only authorized team members can view or edit DRx records. Contact Parth Botre or Hemant
          Botre to request access.
        </AdminNotice>
      </div>
    );
  }

  if (error || !initialData) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          backHref="/admin/drx"
          backLabel="Back to DRx"
          eyebrow="DRx · Doctor Profile"
          title="Doctor Details"
        />
        <AdminNotice tone="error" title="Could not load doctor details">
          {error ?? 'Unexpected error loading DRx records.'}
        </AdminNotice>
      </div>
    );
  }

  const matchingRows = initialData.activities.filter(
    (row) => normalizeDoctorKey(row.doctorName) === doctorKey,
  );

  if (!doctorKey || matchingRows.length === 0) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          backHref="/admin/drx"
          backLabel="Back to DRx"
          eyebrow="DRx · Doctor Profile"
          title="Doctor not found"
          description="No active DRx records matched this doctor."
        />
        <Card>
          <CardContent className="p-0">
            <AdminEmptyState
              icon={Stethoscope}
              title="No activity history found"
              description="The doctor may not have any logged DRx entries yet, or all entries may have been removed or renamed."
              action={
                <Button asChild size="sm" variant="outline">
                  <Link href="/admin/drx">Back to DRx</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Rows are returned newest-first, so the first match carries the latest name and designation.
  const canonicalName = matchingRows[0]?.doctorName.trim() ?? '';
  const uniqueDesignations = Array.from(new Set(matchingRows.map((row) => row.designation)));
  const uniqueRegions = Array.from(new Set(matchingRows.map((row) => row.region.trim())));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        backHref="/admin/drx"
        backLabel="Back to DRx"
        eyebrow="DRx · Doctor Profile"
        title={canonicalName}
        description={`${uniqueDesignations.map((d) => DOCTOR_DESIGNATION_LABELS[d]).join(', ')} · ${uniqueRegions.join(', ')}`}
        badge={
          <Badge variant="secondary" className="gap-1 text-[11px] font-semibold">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private
          </Badge>
        }
      />

      <DoctorActivityPanel
        initialData={initialData}
        lockedDoctor={{ key: doctorKey, name: canonicalName }}
      />
    </div>
  );
}
