import { type PublicProductView } from '@parshlo/types';

/**
 * Curated list and exact display order for public storefront views
 * (Home spotlight and /products catalog). Backend data, API responses,
 * and authenticated B2B/admin catalogs are unaffected.
 */
export const PUBLIC_VISIBLE_PRODUCT_SLUGS = [
  'niddydro-10',
  'niddydro-20-mg',
  'apogest-sr-200',
  'apogest-sr-300',
  'ovaborn',
  'ovaborn-xt',
  'fertinest-f',
  'rgnest',
] as const;

const SLUG_ORDER = new Map<string, number>(
  PUBLIC_VISIBLE_PRODUCT_SLUGS.map((slug, index) => [slug, index]),
);

export function selectOrderedPublicProducts(products: PublicProductView[]): PublicProductView[] {
  return products
    .filter((product) => product.status === 'ACTIVE' && SLUG_ORDER.has(product.slug))
    .sort((a, b) => (SLUG_ORDER.get(a.slug) ?? 0) - (SLUG_ORDER.get(b.slug) ?? 0));
}
