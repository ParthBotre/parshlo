import { ExternalLink, LogOut } from 'lucide-react';
import Link from 'next/link';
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
    <div className="container px-4 py-6 sm:px-6 md:py-8">
      <div className="grid gap-6 md:grid-cols-[260px_minmax(0,1fr)] md:gap-8">
        <aside className="md:sticky md:top-20 md:self-start">
          <div className="border-border/60 bg-card/55 rounded-2xl border p-3 shadow-[0_1px_0_0_hsl(0_0%_100%/0.04)_inset,0_12px_32px_-18px_hsl(0_0%_0%/0.55)] backdrop-blur-xl md:flex md:max-h-[calc(100dvh-6.5rem)] md:flex-col">
            <div className="border-border/50 bg-background/45 mb-3 rounded-xl border p-3">
              <div className="flex items-center gap-3">
                <div className="bg-primary/15 text-primary ring-primary/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tracking-wide ring-1">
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
              <div className="border-border/40 mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5">
                <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-[0.14em]">
                  {isStaff ? 'Admin Console' : 'Member Portal'}
                </span>
                {isStaff ? (
                  <Badge variant="secondary" className="px-2 py-0.5 text-[10px] font-semibold">
                    {primaryRoleLabel(session.user.roles)}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="md:flex-1 md:overflow-y-auto md:overscroll-contain md:pe-1">
              <DashboardNav sections={staffSections} items={isStaff ? undefined : NAV} />
            </div>

            <div className="border-border/50 mt-3 hidden space-y-1.5 border-t pt-3 md:block">
              <Link
                href="/home"
                className="text-muted-foreground hover:bg-accent/60 hover:text-foreground inline-flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                View public site
              </Link>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="text-muted-foreground hover:text-foreground w-full justify-start"
              >
                <a href="/api/auth/logout">
                  <LogOut className="me-2 h-4 w-4" aria-hidden="true" />
                  Sign out
                </a>
              </Button>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 md:hidden">
            <Link
              href="/home"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Public site
            </Link>
            <Button asChild variant="outline" size="sm">
              <a href="/api/auth/logout">
                <LogOut className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </a>
            </Button>
          </div>
        </aside>

        <main className="min-w-0 space-y-6">{children}</main>
      </div>
    </div>
  );
}
