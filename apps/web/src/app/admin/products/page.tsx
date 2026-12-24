import { Package } from 'lucide-react';
import { type Metadata } from 'next';

import { AdminEmptyState, AdminNotice, AdminPageHeader } from '@/components/admin/admin-ui';
import { ProductManagement } from '@/components/admin/product-management';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { listAdminProducts } from '@/lib/api/admin';
import { ApiError } from '@/lib/api-client';
import { getSession } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Admin · Products',
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage(): Promise<JSX.Element> {
  const session = await getSession();
  if (!session) {
    return <></>;
  }
  const canManageProducts = session.user.roles.some(
    (role) => role === 'ADMIN' || role === 'SUPER_ADMIN',
  );
  let products: Awaited<ReturnType<typeof listAdminProducts>> = [];
  let error: string | null = null;
  if (canManageProducts) {
    try {
      products = await listAdminProducts(session.accessToken, { next: { revalidate: 0 } });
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
        eyebrow="Catalog & Buyers"
        title="Products"
        description="Add drafts, update Rate A/B pricing, manage R2 product imagery, and retire SKUs safely."
        badge={
          canManageProducts && !error ? (
            <Badge variant="secondary" className="tabular-nums">
              {products.length} SKUs
            </Badge>
          ) : undefined
        }
      />

      {!canManageProducts ? (
        <AdminNotice tone="warning" title="Restricted access">
          Only admins and super admins can manage products.
        </AdminNotice>
      ) : error ? (
        <AdminNotice tone="error" title="Could not load products">
          {error}
        </AdminNotice>
      ) : null}

      {!error && canManageProducts && products.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <AdminEmptyState
              icon={Package}
              title="No products yet"
              description="Run make db-seed if this is a fresh database, or add your first SKU above."
            />
          </CardContent>
        </Card>
      ) : !error && canManageProducts ? (
        <ProductManagement products={products} />
      ) : null}
    </div>
  );
}
