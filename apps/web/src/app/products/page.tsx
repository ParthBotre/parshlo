import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { type Metadata } from 'next';
import Link from 'next/link';

import { PublicCatalogGrid } from '@/components/catalog/public-catalog-grid';
import { listPublicProducts } from '@/lib/api/products';
import { ApiError } from '@/lib/api-client';
import { selectOrderedPublicProducts } from '@/lib/featured-products';
import { buildCanonicalUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Browse the active Parshlo therapeutic portfolio, including compositions, dosage forms, packaging, and prescription status.',
  alternates: { canonical: buildCanonicalUrl('/products') },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ProductsPage(): Promise<JSX.Element> {
  let products: Awaited<ReturnType<typeof listPublicProducts>> = [];
  try {
    products = await listPublicProducts({ cache: 'no-store' });
  } catch (error) {
    if (!(error instanceof ApiError) && !(error instanceof TypeError)) throw error;
  }

  const visibleProducts = selectOrderedPublicProducts(products);

  return (
    <div>
      <section className="container py-10 md:py-14">
        <h1 className="font-display mb-6 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
          Therapeutic portfolio
        </h1>
        {visibleProducts.length === 0 ? (
          <div className="rounded-[1.75rem] border border-dashed border-black/15 p-12 text-center dark:border-white/15">
            <p className="font-display text-lg font-semibold">Portfolio updating</p>
            <p className="text-muted-foreground mt-2 text-sm">
              Active products are being updated. Please check back shortly.
            </p>
          </div>
        ) : (
          <PublicCatalogGrid products={visibleProducts} preserveFeaturedOrder />
        )}
      </section>

      <section className="bg-[#eaf1eb] px-4 py-16 text-center sm:py-20 dark:bg-[#10211a]">
        <div className="container mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            For verified partners
          </p>
          <h2 className="font-display mt-3 text-balance text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
            Wholesale pricing &amp; ordering
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-6 sm:text-base">
            Sign in with an approved B2B account to view PTS/PTR rates, live stock, and place
            orders.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
            <Link
              href="/auth/sign-in"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200"
            >
              Sign in to order <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/home"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#176b56] hover:underline dark:text-teal-200"
            >
              Back to 3D Spotlight <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
