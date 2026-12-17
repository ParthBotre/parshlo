'use client';

import { type PublicProductView } from '@parshlo/types';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { ProductImage } from '@/components/product-image';
import { SpotlightSlideshow } from '@/components/spotlight-slideshow';
import { cn } from '@/lib/utils';

interface ProtiloShowcaseProps {
  products: PublicProductView[];
}

type ProtiloFilter = 'ALL' | 'DM' | 'SF' | 'CHOCOLATE' | 'KESAR';

const FILTER_OPTIONS: readonly { id: ProtiloFilter; label: string }[] = [
  { id: 'ALL', label: 'All variants' },
  { id: 'DM', label: 'Protilo DM' },
  { id: 'SF', label: 'Protilo SF' },
  { id: 'CHOCOLATE', label: 'Chocolate' },
  { id: 'KESAR', label: 'Kesar' },
];

const easing = [0.2, 0, 0, 1] as const;

function variantName(product: PublicProductView): string {
  const name = product.name.toUpperCase();
  if (name.includes('DM')) return 'Protilo DM';
  if (name.includes('SF')) return 'Protilo SF';
  return 'Protilo';
}

function flavorName(product: PublicProductView): string {
  const name = product.name.toUpperCase();
  if (name.includes('KESAR')) return 'Kesar';
  if (name.includes('CHOCOLATE')) return 'Chocolate';
  if (name.includes('VANILLA')) return 'Vanilla';
  return 'Protein powder';
}

function matchesFilter(product: PublicProductView, filter: ProtiloFilter): boolean {
  if (filter === 'ALL') return true;
  const hay = `${product.name} ${product.slug}`.toUpperCase();
  return hay.includes(filter);
}

export function ProtiloShowcase({ products }: ProtiloShowcaseProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<ProtiloFilter>('ALL');

  const filteredProducts = useMemo(
    () => products.filter((product) => matchesFilter(product, filter)),
    [products, filter],
  );

  const reveal = (delay = 0) => ({
    initial: { y: reducedMotion ? 0 : 20, opacity: reducedMotion ? 1 : 0 },
    whileInView: { y: 0, opacity: 1 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: reducedMotion ? 0.2 : 0.6, delay, ease: easing },
  });

  return (
    <>
      <SpotlightSlideshow
        products={products}
        productCount={products.length}
        eyebrow="Protilo Spotlight"
        secondaryHref="#range"
        secondaryLabel="Compare all variants"
        emptyTitle="Meet the Protilo range."
        emptyDescription="Explore DM, SF, Chocolate, and Kesar protein powder formulations in our catalog."
      />

      <section
        id="range"
        className="container scroll-mt-20 px-4 py-16 sm:py-20 md:py-24"
        aria-labelledby="protilo-range-heading"
      >
        <motion.div {...reveal()} className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            {products.length ? `${products.length} active protein powders` : 'Protein powders'}
          </p>
          <h2
            id="protilo-range-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl"
          >
            Find your Protilo.
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-6 sm:text-base">
            Filter by variant or flavour and open any pack for full nutritional and packaging
            details.
          </p>

          {products.length > 1 && (
            <div
              className="mt-7 flex flex-wrap items-center justify-center gap-2"
              role="group"
              aria-label="Filter Protilo variants"
            >
              {FILTER_OPTIONS.map((option) => {
                const selected = filter === option.id;
                const count =
                  option.id === 'ALL'
                    ? products.length
                    : products.filter((p) => matchesFilter(p, option.id)).length;
                if (option.id !== 'ALL' && count === 0) return null;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={selected}
                    className={cn(
                      'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:focus-visible:outline-teal-300',
                      selected
                        ? 'border-[#176b56] bg-[#176b56] text-white dark:border-teal-300 dark:bg-teal-300 dark:text-[#0b1513]'
                        : 'border-black/10 bg-[#f7faf8] text-[#384d44] hover:border-[#176b56]/40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-teal-300/40',
                    )}
                  >
                    {option.label}
                    <span className="font-mono text-[11px] tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

        {filteredProducts.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.slug}
                {...reveal((index % 3) * 0.06)}
                className={
                  filteredProducts.length === 1
                    ? 'md:col-span-2 lg:col-span-3 lg:mx-auto lg:w-full lg:max-w-md'
                    : ''
                }
              >
                <Link
                  href={`/products/${product.slug}`}
                  className="group flex h-full flex-col rounded-[1.5rem] border border-black/[0.08] bg-[#f7faf8] p-3 transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#176b56]/35 hover:bg-white hover:shadow-[0_22px_45px_-24px_rgba(16,65,52,0.38)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:border-white/10 dark:bg-[#111c19] dark:hover:border-teal-300/35 dark:hover:bg-[#15231f] dark:focus-visible:outline-teal-300"
                >
                  {/* Box-fitted pure white stage (concentric 24px - 12px = 12px/16px) */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1rem] border border-black/[0.06] bg-white">
                    <ProductImage
                      slug={product.slug}
                      alt={`${product.name} product packaging`}
                      imageUrls={product.imageUrls}
                      className="h-full w-full bg-white object-contain p-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      iconClassName="h-16 w-16"
                    />
                    <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full border border-black/10 bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#172b26] backdrop-blur-sm">
                      {flavorName(product)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col px-2 pb-1.5 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#176b56] dark:text-teal-300">
                      {variantName(product)}
                    </p>
                    <h3 className="font-display mt-1 text-xl font-semibold tracking-[-0.025em]">
                      {product.name}
                    </h3>
                    {product.composition && (
                      <p className="text-muted-foreground mt-1.5 line-clamp-2 text-xs leading-5 sm:text-sm">
                        {product.composition}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-black/[0.06] pt-3 text-xs dark:border-white/10">
                      <span className="text-muted-foreground truncate font-medium">
                        {product.packaging}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#176b56] group-hover:underline dark:text-teal-300">
                        View product <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground py-12 text-center text-sm">
            The Protilo range is being updated. Please check back shortly.
          </p>
        )}
      </section>

      <section className="bg-[#eaf1eb] px-4 py-16 text-center sm:py-20 dark:bg-[#10211a]">
        <motion.div {...reveal()} className="container mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            For verified partners
          </p>
          <h2 className="font-display mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            Add Protilo to your next order.
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-7 sm:text-base">
            Wholesale pricing and ordering are available after sign-in.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <Link
              href="/auth/sign-in"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
            >
              Sign in to order <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#176b56] hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-teal-200"
            >
              All products <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      </section>
    </>
  );
}
