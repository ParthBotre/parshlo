import { type Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AdminPageHeader } from '@/components/admin/admin-ui';
import { ExpenseReview } from '@/components/admin/expense-review';
import { getHrDashboard } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Expense Review',
  robots: { index: false, follow: false },
};

export default async function AdminExpensesPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in?next=/admin/expenses');
  }
  if (!session.user.roles.includes('SUPER_ADMIN')) {
    redirect('/admin');
  }

  let dashboard: Awaited<ReturnType<typeof getHrDashboard>> = {
    records: [],
    documents: [],
    salarySlips: [],
    expenseSlips: [],
    expenses: [],
    workLogs: [],
    leaveRequests: [],
  };
  try {
    dashboard = await getHrDashboard(session.accessToken, { next: { revalidate: 0 } });
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Finance & Ops"
        title="Expense Review"
        description="Review and approve monthly employee expense submissions."
      />

      <ExpenseReview initialExpenses={dashboard.expenses} />
    </div>
  );
}
