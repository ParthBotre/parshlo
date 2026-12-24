import { IndianRupee, Plus, ScrollText, Users } from 'lucide-react';
import { type Metadata } from 'next';

import { AdminBuyerCreateForm } from '@/components/admin/admin-buyer-create-form';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/admin-ui';
import { BuyerDirectory } from '@/components/admin/buyer-directory';
import { Badge } from '@/components/ui/badge';
import { listAllBuyers } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';
import { formatINR } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Admin · Buyers',
  robots: { index: false, follow: false },
};

export default async function BuyersPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }
  let buyers: Awaited<ReturnType<typeof listAllBuyers>> = [];
  try {
    buyers = await listAllBuyers(session.accessToken, { next: { revalidate: 0 } });
  } catch (err) {
    if (!(err instanceof ApiError)) {
      throw err;
    }
  }
  const canCreateBuyer = session.user.roles.some(
    (role) => role === 'ADMIN' || role === 'SUPER_ADMIN',
  );
  const totalOrders = buyers.reduce((sum, buyer) => sum + buyer.orderSummary.totalOrders, 0);
  const monthOrders = buyers.reduce((sum, buyer) => sum + buyer.orderSummary.currentMonthOrders, 0);
  const monthRevenuePaise = buyers.reduce(
    (sum, buyer) => sum + buyer.orderSummary.currentMonthPaise,
    0,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog & Buyers"
        title="Buyers"
        description="Register verified buyer accounts and manage approved B2B customers."
        badge={
          <Badge variant="secondary" className="tabular-nums">
            {buyers.length} accounts
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard
          icon={Users}
          label="Approved buyers"
          value={buyers.length}
          hint="Active B2B accounts"
        />
        <AdminStatCard
          icon={ScrollText}
          label="Lifetime orders"
          value={totalOrders}
          hint="Across all buyers"
          tone="neutral"
        />
        <AdminStatCard
          icon={IndianRupee}
          label="This month"
          value={formatINR(monthRevenuePaise)}
          hint={`${monthOrders} ${monthOrders === 1 ? 'order' : 'orders'} placed`}
        />
      </div>

      {canCreateBuyer ? (
        <details className="border-border/60 bg-card/55 group rounded-2xl border p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div>
              <p className="font-display text-sm font-semibold">Add a new buyer</p>
              <p className="text-muted-foreground text-xs">
                Create and verify a B2B account directly without waiting for self-registration.
              </p>
            </div>
            <span className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add buyer
            </span>
          </summary>
          <div className="border-border/50 mt-4 border-t pt-4">
            <AdminBuyerCreateForm />
          </div>
        </details>
      ) : null}

      <BuyerDirectory buyers={buyers} />
    </div>
  );
}
