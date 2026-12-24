import {
  ArrowRight,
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

import { AdminEmptyState, AdminPageHeader, AdminStatCard } from '@/components/admin/admin-ui';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getAnalyticsSummary, getSalesByCity } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';
import { formatINR } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Analytics',
  robots: { index: false, follow: false },
};

export default async function AdminAnalyticsPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }

  let summary: Awaited<ReturnType<typeof getAnalyticsSummary>> | null = null;
  let citySales: Awaited<ReturnType<typeof getSalesByCity>> | null = null;

  try {
    [summary, citySales] = await Promise.all([
      getAnalyticsSummary(session.accessToken, { next: { revalidate: 30 } }),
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
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title="Analytics"
        description="Snapshot of this month's sales, buyer onboarding, and operations."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">
                <ScrollText className="me-1.5 h-4 w-4" aria-hidden="true" />
                View orders
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/place-order">
                <ShoppingCart className="me-1.5 h-4 w-4" aria-hidden="true" />
                Place order
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          icon={BadgeCheck}
          label="Pending KYC"
          value={pendingCount}
          hint={pendingCount > 0 ? 'Needs review' : 'All clear'}
          href="/admin/kyc"
          tone={pendingCount > 0 ? 'warning' : 'primary'}
        />
        <AdminStatCard
          icon={Users}
          label="Approved buyers"
          value={summary?.approvedBuyers ?? 0}
          hint="Active accounts"
          href="/admin/buyers"
        />
        <AdminStatCard
          icon={ScrollText}
          label="Orders this month"
          value={summary?.ordersThisMonth ?? 0}
          hint="Open order ledger"
          href="/admin/orders"
        />
        <AdminStatCard
          icon={IndianRupee}
          label="Gross this month"
          value={formatINR(summary?.grossThisMonthPaise ?? 0)}
          hint="View breakdown"
          href="/admin/analytics/gross"
        />
      </div>

      <Card className="min-w-0 overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <div className="bg-primary/12 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">
                  City-wise sales
                </h2>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {formatINR(citySales?.totalGrossPaise ?? 0)} across {citySales?.totalOrders ?? 0}{' '}
                  orders this month
                </p>
              </div>
            </div>
            <Link
              href="/admin/analytics/gross"
              className="text-primary inline-flex items-center gap-1 text-xs font-semibold hover:underline"
            >
              Full analytics
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {cityRows.length === 0 ? (
            <div className="border-border/60 border-t">
              <AdminEmptyState
                compact
                icon={MapPin}
                title="No city sales yet"
                description="Completed orders for this month will appear grouped by city."
              />
            </div>
          ) : (
            <div className="border-border/60 overflow-x-auto border-t">
              <table className="w-full min-w-[500px] text-sm">
                <thead className="bg-secondary/40 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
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

      <section aria-labelledby="quick-access-heading" className="space-y-3">
        <h2
          id="quick-access-heading"
          className="text-muted-foreground text-[11px] font-semibold uppercase tracking-[0.14em]"
        >
          Operations Hub
        </h2>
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
          <div className="bg-primary/12 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
              <ArrowRight
                className="text-muted-foreground/50 group-hover:text-primary h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{description}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
