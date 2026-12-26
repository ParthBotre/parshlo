'use client';

import { type ProductForm, type PublicProductView } from '@parshlo/types';
import { ArrowUpRight, BadgeCheck, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { ProductImage } from '@/components/product-image';
import { getPublicProductComposition, getPublicProductPackaging } from '@/lib/featured-products';
import {
  type CatalogSortOption,
  extractCatalogCategories,
  filterAndSortPublicProducts,
  formatProductForm,
  summarizeProductForms,
} from '@/lib/public-catalog';
import { cn } from '@/lib/utils';

export function PublicCatalogGrid({
  products,
  preserveFeaturedOrder = false,
}: {
  products: PublicProductView[];
  preserveFeaturedOrder?: boolean;
}): JSX.Element {
  const [query, setQuery] = useState('');
  const [selectedForm, setSelectedForm] = useState<ProductForm | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [rxOnly, setRxOnly] = useState(false);
  const [sort, setSort] = useState<CatalogSortOption>('featured');

  const formSummaries = useMemo(() => summarizeProductForms(products), [products]);
  const categories = useMemo(() => extractCatalogCategories(products), [products]);

  const visibleProducts = useMemo(
    () =>
      filterAndSortPublicProducts(products, {
        query,
        form: selectedForm,
        category: selectedCategory,
        rxOnly,
        sort,
        preserveFeaturedOrder,
      }),
    [products, query, selectedForm, selectedCategory, rxOnly, sort, preserveFeaturedOrder],
  );

  const isFiltered =
    query.trim().length > 0 || selectedForm !== 'ALL' || selectedCategory !== 'ALL' || rxOnly;

  const resetFilters = () => {
    setQuery('');
    setSelectedForm('ALL');
    setSelectedCategory('ALL');
    setRxOnly(false);
  };

  return (
    <div className="space-y-8">
      {/* Search & Filter Console */}
      <div className="rounded-[1.75rem] border border-black/[0.08] bg-[#f6faf7] p-4 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#101916]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search by product name, composition, or pack…"
              aria-label="Search products"
              className="border-input bg-background placeholder:text-muted-foreground h-11 w-full rounded-xl border pl-10 pr-10 text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#176b56] sm:text-sm dark:focus-visible:ring-teal-300"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="text-muted-foreground hover:text-foreground absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-muted-foreground sr-only">
              Sort products
            </label>
            <div className="relative flex items-center">
              <SlidersHorizontal
                className="text-muted-foreground pointer-events-none absolute left-3 h-3.5 w-3.5"
                aria-hidden="true"
              />
              <select
                id="catalog-sort"
                value={sort}
                onChange={(event) => setSort(event.currentTarget.value as CatalogSortOption)}
                className="border-input bg-background h-11 rounded-xl border pl-8 pr-8 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#176b56] dark:focus-visible:ring-teal-300"
              >
                <option value="featured">Featured order</option>
                <option value="name-asc">Name: A – Z</option>
                <option value="name-desc">Name: Z – A</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setRxOnly((prev) => !prev)}
              aria-pressed={rxOnly}
              className={cn(
                'inline-flex h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:focus-visible:outline-teal-300',
                rxOnly
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-900 dark:border-amber-300/40 dark:bg-amber-400/15 dark:text-amber-200'
                  : 'border-input bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Rx only
            </button>
          </div>
        </div>

        {/* Dosage Form Filter Chips */}
        {formSummaries.length > 1 && (
          <div
            className="mt-4 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by dosage form"
          >
            <button
              type="button"
              onClick={() => setSelectedForm('ALL')}
              aria-pressed={selectedForm === 'ALL'}
              className={cn(
                'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:focus-visible:outline-teal-300',
                selectedForm === 'ALL'
                  ? 'border-[#176b56] bg-[#176b56] text-white dark:border-teal-300 dark:bg-teal-300 dark:text-[#0b1513]'
                  : 'border-black/10 bg-white/80 text-[#384d44] hover:border-[#176b56]/40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-teal-300/40',
              )}
            >
              All forms
              <span className="font-mono text-[11px] tabular-nums opacity-75">
                {products.length}
              </span>
            </button>
            {formSummaries.map((item) => {
              const active = selectedForm === item.form;
              return (
                <button
                  key={item.form}
                  type="button"
                  onClick={() => setSelectedForm(active ? 'ALL' : item.form)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:focus-visible:outline-teal-300',
                    active
                      ? 'border-[#176b56] bg-[#176b56] text-white dark:border-teal-300 dark:bg-teal-300 dark:text-[#0b1513]'
                      : 'border-black/10 bg-white/80 text-[#384d44] hover:border-[#176b56]/40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-teal-300/40',
                  )}
                >
                  {item.pluralLabel}
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Category Filter Chips (when multiple categories exist) */}
        {categories.length > 1 && (
          <div
            className="mt-2.5 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              aria-pressed={selectedCategory === 'ALL'}
              className={cn(
                'min-h-8 rounded-full px-3 text-xs font-medium transition-colors',
                selectedCategory === 'ALL'
                  ? 'bg-[#176b56]/12 text-[#176b56] dark:bg-teal-300/15 dark:text-teal-200'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              All categories
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'ALL' : cat)}
                  aria-pressed={active}
                  className={cn(
                    'min-h-8 rounded-full px-3 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#176b56]/12 text-[#176b56] dark:bg-teal-300/15 dark:text-teal-200'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 text-xs dark:border-white/10">
          <p className="text-muted-foreground tabular-nums" role="status" aria-live="polite">
            {visibleProducts.length === products.length
              ? `Showing all ${products.length} active products`
              : `Showing ${visibleProducts.length} of ${products.length} active products`}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-[#176b56] hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current dark:text-teal-300"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {visibleProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-black/15 px-6 py-16 text-center dark:border-white/15">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#176b56]/10 text-[#176b56] dark:bg-teal-300/10 dark:text-teal-300">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-display mt-4 text-lg font-semibold">No matching products</p>
          <p className="text-muted-foreground mt-1 max-w-md text-sm">
            Try clearing your search query or switching dosage form filters to view the full active
            portfolio.
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#176b56] px-5 text-sm font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[#10513f] active:scale-[0.96] dark:bg-teal-300 dark:text-[#0b1513] dark:hover:bg-teal-200"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product) => (
            <Link
              key={product.slug}
              href={`/products/${product.slug}`}
              className="group flex h-full flex-col rounded-[1.5rem] border border-black/[0.08] bg-[#f7faf8] p-3 transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#176b56]/35 hover:bg-white hover:shadow-[0_22px_45px_-24px_rgba(16,65,52,0.38)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b56] dark:border-white/10 dark:bg-[#111c19] dark:hover:border-teal-300/35 dark:hover:bg-[#15231f] dark:focus-visible:outline-teal-300"
            >
              {/* Box-fitted pure white product stage (concentric 24px - 12px = 12px/16px) */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1rem] border border-black/[0.06] bg-white">
                <ProductImage
                  slug={product.slug}
                  alt={`${product.name} product packaging`}
                  imageUrls={product.imageUrls}
                  className="h-full w-full bg-white object-contain p-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  iconClassName="h-16 w-16"
                />
                <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full border border-black/10 bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#172b26] backdrop-blur-sm">
                  {formatProductForm(product.form)}
                </span>
                {product.prescriptionRequired ? (
                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-50/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-900 backdrop-blur-sm">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Rx
                  </span>
                ) : (
                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-50/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-900 backdrop-blur-sm">
                    <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                    OTC
                  </span>
                )}
              </div>

              {/* Metadata */}
              <div className="flex flex-1 flex-col px-2 pb-1.5 pt-4">
                {product.category && product.category !== 'Catalog' && (
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#176b56] dark:text-teal-300">
                    {product.category}
                  </p>
                )}
                <h2 className="font-display mt-1 line-clamp-2 text-lg font-semibold leading-snug tracking-[-0.02em]">
                  {product.name}
                </h2>
                <p className="text-muted-foreground mt-1.5 line-clamp-2 text-xs leading-5 sm:text-sm">
                  {getPublicProductComposition(product) || product.description}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-black/[0.06] pt-3 text-xs dark:border-white/10">
                  <span className="text-muted-foreground truncate font-medium">
                    {getPublicProductPackaging(product)}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#176b56] group-hover:underline dark:text-teal-300">
                    Details <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
