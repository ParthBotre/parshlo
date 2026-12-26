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

/**
 * Verified compositions read directly from the live product packaging images.
 * Used for public UI display, meta descriptions, and structured data without
 * modifying backend/database records.
 */
export const PUBLIC_PRODUCT_COMPOSITIONS: Readonly<
  Partial<Record<(typeof PUBLIC_VISIBLE_PRODUCT_SLUGS)[number], string>>
> = {
  'niddydro-10': 'Dydrogesterone Tablets IP 10 mg',
  'niddydro-20-mg': 'Dydrogesterone Sustained Release Tablets 20 mg',
  'apogest-sr-200': 'Progesterone Sustained Release Tablets 200 mg',
  'apogest-sr-300': 'Progesterone Sustained Release Tablets 300 mg',
  ovaborn: 'Myo-Inositol & Metformin Hydrochloride (SR) Tablets',
  'ovaborn-xt':
    'Myo-Inositol, N-Acetylcysteine, Vitamin D2, Berberine, Chromium Picolinate, Vitex Agnus Extract, Fenugreek Extract and Grape Seed Extract Tablets',
  'fertinest-f':
    'L-Arginine, Melatonin, Astaxanthin, Green Tea Extract, Magnesium, Selenium and Zinc Tablets',
  rgnest: 'L-Arginine & Proanthocyanidin Granules',
};

export function getPublicProductComposition(
  product: Pick<PublicProductView, 'slug' | 'composition'>,
): string {
  const curated =
    PUBLIC_PRODUCT_COMPOSITIONS[product.slug as (typeof PUBLIC_VISIBLE_PRODUCT_SLUGS)[number]];
  return curated ?? product.composition.trim();
}

/**
 * Verified packaging overrides for public UI display where live packaging
 * differs from the stored backend record. Backend/DB records remain untouched.
 */
export const PUBLIC_PRODUCT_PACKAGING: Readonly<
  Partial<Record<(typeof PUBLIC_VISIBLE_PRODUCT_SLUGS)[number], string>>
> = {
  ovaborn: '10x1x10 Tablets',
};

export function getPublicProductPackaging(
  product: Pick<PublicProductView, 'slug' | 'packaging'>,
): string {
  const curated =
    PUBLIC_PRODUCT_PACKAGING[product.slug as (typeof PUBLIC_VISIBLE_PRODUCT_SLUGS)[number]];
  return curated ?? product.packaging;
}

export function selectOrderedPublicProducts(products: PublicProductView[]): PublicProductView[] {
  return products
    .filter((product) => product.status === 'ACTIVE' && SLUG_ORDER.has(product.slug))
    .sort((a, b) => (SLUG_ORDER.get(a.slug) ?? 0) - (SLUG_ORDER.get(b.slug) ?? 0));
}
