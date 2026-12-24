import { type Metadata } from 'next';

import { AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { EmployeeManagement } from '@/components/admin/employee-management';
import { Badge } from '@/components/ui/badge';
import { listEmployees } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Permissions',
  robots: { index: false, follow: false },
};

export default async function EmployeesPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) return <></>;

  const canManageEmployees = session.user.roles.includes('SUPER_ADMIN');
  let employees: Awaited<ReturnType<typeof listEmployees>> = [];
  let error: string | null = null;

  if (canManageEmployees) {
    try {
      employees = await listEmployees(session.accessToken, { next: { revalidate: 0 } });
    } catch (err) {
      if (err instanceof ApiError) {
        error = err.problem.detail ?? err.problem.title;
      } else {
        throw err;
      }
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Team & HR"
        title="Permissions"
        description="Create, suspend, and update internal admin roles without touching seed files."
        badge={
          canManageEmployees && !error ? (
            <Badge variant="secondary" className="tabular-nums">
              {employees.length} members
            </Badge>
          ) : undefined
        }
      />

      {!canManageEmployees ? (
        <AdminNotice tone="warning" title="Restricted access">
          Only super admins can manage employee permissions.
        </AdminNotice>
      ) : error ? (
        <AdminNotice tone="error" title="Could not load employees">
          {error}
        </AdminNotice>
      ) : (
        <EmployeeManagement employees={employees} />
      )}
    </div>
  );
}
