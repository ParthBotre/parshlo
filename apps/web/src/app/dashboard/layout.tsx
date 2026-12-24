import { LogOut } from 'lucide-react';
import { redirect } from 'next/navigation';

import { DashboardNav, type NavItem } from '@/components/dashboard/dashboard-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildAdminNavSections, primaryRoleLabel, userInitials } from '@/lib/admin-nav';
import { getSession } from '@/lib/auth/session';

const NAV: readonly NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: 'dashboard' },
  { href: '/dashboard/catalog', label: 'Products', icon: 'catalog' },
  { href: '/dashboard/orders', label: 'Orders', icon: 'orders' },
  { href: '/dashboard/reports', label: 'Work Reports', icon: 'reports' },
  { href: '/dashboard/salary-slips', label: 'Salary Slips', icon: 'salary' },
  { href: '/dashboard/expenses', label: 'Expenses', icon: 'expenses' },
];

const STAFF_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'SALES_MANAGER']);

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in?next=/dashboard');
  }
  const isStaff = session.user.roles.some((role) => STAFF_ROLES.has(role));
  const staffSections = isStaff ? buildAdminNavSections(session.user.roles) : undefined;
  const initials = userInitials(session.user.fullName, session.user.email);

  return (
    <div className="container px-4 py-6 sm:px-6 md:py-10">
      <div className="grid gap-6 md:grid-cols-[248px_minmax(0,1fr)] md:gap-8">
        <aside className="md:sticky md:top-24 md:flex md:max-h-[calc(100dvh-7rem)] md:flex-col md:self-start md:overflow-y-auto md:overscroll-contain md:pe-2">
          <div className="border-border/60 bg-card/70 mb-5 rounded-2xl border p-3.5 shadow-[0_1px_0_0_hsl(0_0%_100%/0.04)_inset]">
            <div className="flex items-center gap-3">
              <div className="bg-primary/15 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tracking-wide">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight">
                  {session.user.fullName}
                </p>
                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                  {session.user.email}
                </p>
              </div>
            </div>
            <div className="border-border/50 mt-3 flex items-center justify-between gap-2 border-t pt-2.5">
              <span className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
                {isStaff ? 'Admin Console' : 'Member Portal'}
              </span>
              {isStaff ? (
                <Badge variant="secondary" className="px-2 py-0.5 text-[10px] font-semibold">
                  {primaryRoleLabel(session.user.roles)}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="flex-1">
            <DashboardNav sections={staffSections} items={isStaff ? undefined : NAV} />
          </div>

          <div className="border-border/50 mt-6 border-t pt-4">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="text-muted-foreground hover:text-foreground w-full justify-start"
            >
              <a href="/api/auth/logout">
                <LogOut className="me-2 h-4 w-4" />
                Sign out
              </a>
            </Button>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
