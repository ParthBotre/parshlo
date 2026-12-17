import { ArrowRight, ArrowUpRight, Layers, Sparkles } from 'lucide-react';
import { type Metadata } from 'next';
import Link from 'next/link';

import { PublicCatalogGrid } from '@/components/catalog/public-catalog-grid';
import { listPublicProducts } from '@/lib/api/products';
import { ApiError } from '@/lib/api-client';
import { summarizeProductForms } from '@/lib/public-catalog';

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Browse the active Parshlo therapeutic portfolio, including compositions, dosage forms, packaging, and prescription status.',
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

  const activeProducts = products.filter((product) => product.status === 'ACTIVE');
  const formBreakdown = summarizeProductForms(activeProducts).slice(0, 4);

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#ffffff_0%,#eef5f0_56%,#dfebe4_100%)] text-[#11241e] dark:bg-[radial-gradient(ellipse_at_50%_0%,#102b23_0%,#07110e_58%,#040907_100%)] dark:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_80%_18%,rgba(23,107,86,0.14),transparent_48%)] dark:bg-[radial-gradient(circle_at_80%_18%,rgba(45,212,191,0.14),transparent_48%)]"
        />
        <div className="container relative py-14 md:py-20">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="bg-[#176b56]/8 inline-flex items-center gap-2 rounded-full border border-[#176b56]/20 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#176b56] dark:border-teal-300/25 dark:bg-teal-300/10 dark:text-teal-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Parshlo Product Library</span>
                {activeProducts.length > 0 && (
                  <>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">{activeProducts.length} active</span>
                  </>
                )}
              </div>

              <h1 className="font-display mt-5 text-balance text-4xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-5xl md:text-6xl">
                Therapeutic portfolio.
              </h1>
              <p className="mt-4 max-w-xl text-balance text-sm leading-6 text-[#4c6158] sm:text-base sm:leading-7 dark:text-slate-300">
                Explore active formulations by name, composition, or dosage form. Open any product
                for complete packaging and prescription details.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/home"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-5 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  3D Spotlight
                </Link>
                <Link
                  href="/gynae-spotlight"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/10 bg-white/75 px-4 text-sm font-medium text-[#172b26] transition-colors hover:border-[#176b56]/40 hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-teal-300/40 dark:hover:bg-white/10"
                >
                  Gynae Spotlight <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/protilo"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/10 bg-white/75 px-4 text-sm font-medium text-[#172b26] transition-colors hover:border-[#176b56]/40 hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-teal-300/40 dark:hover:bg-white/10"
                >
                  Protilo <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {formBreakdown.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[440px] lg:grid-cols-2">
                {formBreakdown.map((item) => (
                  <div
                    key={item.form}
                    className="rounded-2xl border border-black/[0.07] bg-white/70 p-4 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06]"
                  >
                    <p className="font-display text-2xl font-semibold tabular-nums text-[#176b56] dark:text-teal-300">
                      {item.count}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#4c6158] dark:text-slate-300">
                      {item.pluralLabel}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container py-12 md:py-16">
        {activeProducts.length === 0 ? (
          <div className="rounded-[1.75rem] border border-dashed border-black/15 p-12 text-center dark:border-white/15">
            <p className="font-display text-lg font-semibold">Portfolio updating</p>
            <p className="text-muted-foreground mt-2 text-sm">
              Active products are being updated. Please check back shortly.
            </p>
          </div>
        ) : (
          <PublicCatalogGrid products={activeProducts} />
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
