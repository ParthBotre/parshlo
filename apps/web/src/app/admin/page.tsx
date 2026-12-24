import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  IndianRupee,
  MapPin,
  ScrollText,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { type Metadata } from 'next';
import Link from 'next/link';

import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getAnalyticsSummary, getSalesByCity, listPendingKyc } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';
import { formatDateIst } from '@/lib/format-datetime';
import { formatINR } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Analytics',
  robots: { index: false, follow: false },
};

function kycStatusVariant(status: string): 'warning' | 'secondary' | 'destructive' {
  if (status === 'REJECTED') return 'destructive';
  if (status === 'SUBMITTED' || status === 'PENDING_REVIEW' || status === 'UNDER_REVIEW') {
    return 'warning';
  }
  return 'secondary';
}

export default async function AdminAnalyticsPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }

  let summary: Awaited<ReturnType<typeof getAnalyticsSummary>> | null = null;
  let pending: Awaited<ReturnType<typeof listPendingKyc>> = [];
  let citySales: Awaited<ReturnType<typeof getSalesByCity>> | null = null;

  try {
    [summary, pending, citySales] = await Promise.all([
      getAnalyticsSummary(session.accessToken, { next: { revalidate: 30 } }),
      listPendingKyc(session.accessToken, { next: { revalidate: 30 } }),
      getSalesByCity(session.accessToken, { next: { revalidate: 30 } }),
    ]);
  } catch (err) {
    if (!(err instanceof ApiError)) {
      throw err;
    }
  }

  const cityRows = citySales?.rows ?? [];
  const pendingCount = summary?.pendingKyc ?? 0;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Overview"
        title="Analytics"
        description="Snapshot of this month's sales, buyer onboarding, and operations."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">
                <ScrollText className="me-1.5 h-4 w-4" />
                View orders
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/place-order">
                <ShoppingCart className="me-1.5 h-4 w-4" />
                Place order
              </Link>
            </Button>
          </>
        }
      />

      {/* Primary KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={BadgeCheck}
          label="Pending KYC"
          value={pendingCount}
          hint={pendingCount > 0 ? 'Needs review' : 'All clear'}
          href="/admin/kyc"
          accent={pendingCount > 0 ? 'warning' : undefined}
        />
        <Stat
          icon={Users}
          label="Approved buyers"
          value={summary?.approvedBuyers ?? 0}
          hint="Active accounts"
          href="/admin/buyers"
        />
        <Stat
          icon={ScrollText}
          label="Orders this month"
          value={summary?.ordersThisMonth ?? 0}
          hint="Open order ledger"
          href="/admin/orders"
        />
        <Stat
          icon={IndianRupee}
          label="Gross this month"
          value={formatINR(summary?.grossThisMonthPaise ?? 0)}
          hint="View breakdown"
          href="/admin/analytics/gross"
          accent="primary"
        />
      </div>

      {/* Main executive split: City-wise sales + Pending KYC queue */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card className="min-w-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-3">
                <div className="bg-primary/12 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold tracking-tight">
                    City-wise sales
                  </h2>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {formatINR(citySales?.totalGrossPaise ?? 0)} across{' '}
                    {citySales?.totalOrders ?? 0} orders this month
                  </p>
                </div>
              </div>
              <Link
                href="/admin/analytics/gross"
                className="text-primary inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              >
                Full analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {cityRows.length === 0 ? (
              <div className="border-border/60 border-t px-6 py-10 text-center">
                <MapPin className="text-muted-foreground/50 mx-auto h-8 w-8" />
                <p className="text-muted-foreground mt-2 text-sm">
                  No city sales recorded this month yet.
                </p>
              </div>
            ) : (
              <div className="border-border/60 overflow-x-auto border-t">
                <table className="w-full min-w-[500px] text-sm">
                  <thead className="bg-secondary/40 text-muted-foreground text-start text-[11px] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 text-start">City</th>
                      <th className="px-4 py-3 text-end">Orders</th>
                      <th className="px-4 py-3 text-end">Gross</th>
                      <th className="px-5 py-3 text-end">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border/50 divide-y">
                    {cityRows.map((row) => (
                      <tr
                        key={`${row.city}-${row.state}`}
                        className="hover:bg-accent/35 transition-colors duration-150"
                      >
                        <td className="px-5 py-3 font-medium">
                          <span>{row.city}</span>
                          <span className="text-muted-foreground font-normal"> · {row.state}</span>
                        </td>
                        <td className="px-4 py-3 text-end font-mono tabular-nums">
                          {row.orderCount}
                        </td>
                        <td className="px-4 py-3 text-end font-mono font-medium tabular-nums">
                          {formatINR(row.grossPaise)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-2.5">
                            <div
                              aria-hidden="true"
                              className="bg-secondary h-1.5 w-16 overflow-hidden rounded-full"
                            >
                              <div
                                className="bg-primary h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.max(4, Number(row.sharePercent) || 0))}%`,
                                }}
                              />
                            </div>
                            <span className="w-11 text-end font-mono text-xs tabular-nums">
                              {row.sharePercent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/12 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-amber-600 dark:text-amber-300">
                  <BadgeCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold tracking-tight">
                    Pending verification
                  </h2>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {pending.length} {pending.length === 1 ? 'application' : 'applications'} in
                    queue
                  </p>
                </div>
              </div>
              <Link
                href="/admin/kyc"
                className="text-primary inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              >
                Open queue
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {pending.length === 0 ? (
              <div className="border-border/60 border-t px-6 py-10 text-center">
                <BadgeCheck className="text-primary/50 mx-auto h-8 w-8" />
                <p className="mt-2 text-sm font-medium">Queue is all clear</p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  New buyer KYC submissions will appear here.
                </p>
              </div>
            ) : (
              <div className="border-border/60 overflow-x-auto border-t">
                <table className="w-full min-w-[360px] text-sm">
                  <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 text-start">Business</th>
                      <th className="px-3 py-3 text-start">Status</th>
                      <th className="px-5 py-3 text-end">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border/50 divide-y">
                    {pending.slice(0, 6).map((k) => (
                      <tr key={k.id} className="hover:bg-accent/35 transition-colors duration-150">
                        <td className="max-w-[180px] truncate px-5 py-3 font-medium">
                          <Link href="/admin/kyc" className="hover:text-primary hover:underline">
                            {k.businessName}
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          <Badge
                            variant={kycStatusVariant(k.status)}
                            className="whitespace-nowrap text-[11px]"
                          >
                            {k.status.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="text-muted-foreground whitespace-nowrap px-5 py-3 text-end text-xs tabular-nums">
                          {formatDateIst(k.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick workspace shortcuts */}
      <section aria-labelledby="quick-access-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="quick-access-heading"
            className="text-muted-foreground text-xs font-semibold uppercase tracking-wider"
          >
            Operations Hub
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <ShortcutCard
            icon={BarChart3}
            title="Secondary sales"
            description="Compare stockist primary stock against secondary sale and closing stock."
            href="/admin/analytics/secondary-sales"
          />
          <ShortcutCard
            icon={Users}
            title="Buyer directory"
            description="Manage approved accounts, rate tiers, GSTINs, and buyer profiles."
            href="/admin/buyers"
          />
          <ShortcutCard
            icon={Truck}
            title="Logistics & finance"
            description="Track courier statements, dockets, receipts, and dispatch costs."
            href="/admin/finance/logistics"
          />
        </div>
      </section>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  href,
  accent,
}: {
  icon: typeof BadgeCheck;
  label: string;
  value: number | string;
  hint: string;
  href: string;
  accent?: 'warning' | 'primary';
}): JSX.Element {
  const iconClass =
    accent === 'warning'
      ? 'bg-amber-500/12 text-amber-600 dark:text-amber-300'
      : 'bg-primary/12 text-primary';

  return (
    <Link href={href} className="group block focus-visible:outline-none">
      <Card className="group-hover:border-primary/40 group-focus-visible:ring-ring h-full transition-colors duration-150 group-focus-visible:ring-2">
        <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <ArrowUpRight className="text-muted-foreground/50 group-hover:text-primary h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
          </div>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              {label}
            </p>
            <p className="font-display mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight">
              {value}
            </p>
            <p className="text-muted-foreground mt-1 text-xs">{hint}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function ShortcutCard({
  icon: Icon,
  title,
  description,
  href,
}: {
  icon: typeof BadgeCheck;
  title: string;
  description: string;
  href: string;
}): JSX.Element {
  return (
    <Link href={href} className="group block focus-visible:outline-none">
      <Card className="group-hover:border-primary/40 group-focus-visible:ring-ring h-full transition-colors duration-150 group-focus-visible:ring-2">
        <CardContent className="flex h-full items-start gap-3.5 p-5">
          <div className="bg-primary/12 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
              <ArrowRight className="text-muted-foreground/50 group-hover:text-primary h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:translate-x-0.5" />
            </div>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{description}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
