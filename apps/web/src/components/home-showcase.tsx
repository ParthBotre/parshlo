'use client';

import { type PublicProductView } from '@parshlo/types';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { ProductImage } from '@/components/product-image';
import { SpotlightSlideshow } from '@/components/spotlight-slideshow';
import { getPublicProductComposition } from '@/lib/featured-products';

interface HomeShowcaseProps {
  spotlight: PublicProductView[];
  productCount: number;
}

const easing = [0.2, 0, 0, 1] as const;

export function HomeShowcase({ spotlight, productCount }: HomeShowcaseProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const featuredGrid = spotlight.slice(1, 5);
  const reveal = (delay = 0) => ({
    initial: { y: reducedMotion ? 0 : 20, opacity: reducedMotion ? 1 : 0 },
    whileInView: { y: 0, opacity: 1 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: reducedMotion ? 0.2 : 0.6, delay, ease: easing },
  });

  return (
    <>
      <SpotlightSlideshow products={spotlight} productCount={productCount} />

      {featuredGrid.length > 0 && (
        <section
          className="container px-4 py-20 sm:py-24 md:py-28"
          aria-labelledby="latest-products-heading"
        >
          <motion.div {...reveal()} className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
              In the spotlight
            </p>
            <h2
              id="latest-products-heading"
              className="font-display mt-4 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl"
            >
              More from the lineup.
            </h2>
            <p className="text-muted-foreground mt-4 text-sm leading-6 sm:text-base">
              A closer look at the featured formulations across our portfolio.
            </p>
          </motion.div>
          <div className="grid gap-5 md:grid-cols-2">
            {featuredGrid.map((product, index) => (
              <motion.div key={product.slug} {...reveal(index % 2 ? 0.1 : 0)}>
                <Link
                  href={`/products/${product.slug}`}
                  className="group flex min-h-[410px] flex-col items-center overflow-hidden rounded-[1.75rem] border border-black/[0.06] bg-[#f5f7f5] px-5 pb-7 pt-9 text-center transition-colors hover:bg-[#edf3ed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] sm:min-h-[470px] sm:px-8 sm:pt-11 dark:border-white/10 dark:bg-[#121c19] dark:hover:bg-[#182621] dark:focus-visible:outline-teal-300"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#39735d] dark:text-teal-300">
                    {product.form}
                  </p>
                  <h3 className="font-display mt-3 text-balance text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
                    {product.name}
                  </h3>
                  <p className="text-muted-foreground mt-2 line-clamp-2 max-w-md text-balance text-sm leading-6">
                    {getPublicProductComposition(product) || product.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#176b56] group-hover:underline dark:text-teal-200">
                    Explore <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="mt-auto flex h-[200px] w-full max-w-[400px] items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm sm:h-[235px]">
                    <ProductImage
                      slug={product.slug}
                      alt={`${product.name} product packaging`}
                      imageUrls={product.imageUrls}
                      className="h-full w-full bg-white object-contain p-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      iconClassName="h-16 w-16"
                    />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-[#eaf1eb] px-4 py-20 text-center sm:py-24 dark:bg-[#10211a]">
        <motion.div {...reveal()} className="container mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            The complete range
          </p>
          <h2 className="font-display mt-4 text-balance text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:text-5xl">
            Find the right product.
          </h2>
          <p className="text-muted-foreground mt-4 text-sm leading-7 sm:text-base">
            Explore compositions, strengths, and pack formats across the full Parshlo portfolio.
          </p>
          <Link
            href="/products"
            className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#176b56] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300"
          >
            Browse {productCount ? `all ${productCount}` : 'all'} products{' '}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>
      </section>

      <section className="container px-4 py-20 text-center sm:py-24">
        <motion.div {...reveal()} className="mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#176b56] dark:text-teal-300">
            For verified partners
          </p>
          <h2 className="font-display mt-4 text-balance text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
            Ready to order?
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-6 sm:text-base">
            Wholesale pricing and ordering are available after sign-in.
          </p>
          <Link
            href="/auth/sign-in"
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#176b56] hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-teal-200"
          >
            Sign in to order <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>
      </section>
    </>
  );
}
