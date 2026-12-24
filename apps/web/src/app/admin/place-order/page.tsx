import { type Metadata } from 'next';

import { AdminPlaceOrderPanel } from '@/components/admin/admin-place-order-panel';
import { AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { listAllBuyers } from '@/lib/api/admin';
import { listBuyerCatalog } from '@/lib/api/products';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Place order',
  robots: { index: false, follow: false },
};

export default async function AdminPlaceOrderPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }

  let buyers: Awaited<ReturnType<typeof listAllBuyers>> = [];
  let products: Awaited<ReturnType<typeof listBuyerCatalog>> = [];
  let error: string | null = null;

  try {
    [buyers, products] = await Promise.all([
      listAllBuyers(session.accessToken, { next: { revalidate: 0 } }),
      listBuyerCatalog(session.accessToken, { next: { revalidate: 30 } }),
    ]);
  } catch (err) {
    if (err instanceof ApiError) {
      error = err.problem.detail ?? err.problem.title;
    } else {
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Sales & Orders"
        title="Place order"
        description="Create a B2B order on behalf of a verified buyer — ideal for phone or email requests."
        backHref="/admin/orders"
        backLabel="Back to orders"
      />

      {error ? (
        <AdminNotice tone="error" title="Could not load order workspace">
          {error}
        </AdminNotice>
      ) : (
        <AdminPlaceOrderPanel buyers={buyers} products={products} />
      )}
    </div>
  );
}
