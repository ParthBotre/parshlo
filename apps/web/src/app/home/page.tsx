import { type Metadata } from 'next';

import { HomeShowcase } from '@/components/home-showcase';
import { listPublicProducts } from '@/lib/api/products';
import { ApiError } from '@/lib/api-client';
import { latestProducts } from '@/lib/latest-products';

export const metadata: Metadata = {
  title: 'Product Spotlight',
  description:
    'Explore the active Parshlo pharmaceutical formulations in an interactive 3D product spotlight.',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage(): Promise<JSX.Element> {
  let products: Awaited<ReturnType<typeof listPublicProducts>> = [];
  try {
    products = await listPublicProducts({ cache: 'no-store' });
  } catch (error) {
    if (!(error instanceof ApiError) && !(error instanceof TypeError)) throw error;
  }

  const activeProducts = products.filter((product) => product.status === 'ACTIVE');

  return (
    <HomeShowcase
      spotlight={latestProducts(activeProducts, activeProducts.length)}
      productCount={activeProducts.length}
    />
  );
}
