import { type PublicProductView } from '@parshlo/types';

import { PUBLIC_VISIBLE_PRODUCT_SLUGS } from '@/lib/featured-products';
import { site } from '@/lib/site';

const CURATED_SLUG_SET = new Set<string>(PUBLIC_VISIBLE_PRODUCT_SLUGS);

export function isPubliclyCuratedSlug(slug: string): boolean {
  return CURATED_SLUG_SET.has(slug);
}

/**
 * Always anchors canonical URLs to the trusted static `site.url` origin —
 * never to request headers — preventing host-header / cache poisoning.
 */
export function buildCanonicalUrl(pathname: string): string {
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${site.url}${normalizedPath}`;
}

/**
 * Safely serializes JSON-LD to prevent `</script>` breakout and HTML/JS
 * injection if any field contains special characters or Unicode line separators.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Allow only safe `https://` URLs or root-relative image paths inside JSON-LD. */
function toSafePublicImageUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) {
    return `${site.url}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Organization structured data using only public brand details.
 * Intentionally omits raw email address to reduce automated scraper harvesting.
 */
export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.name,
    url: site.url,
    logo: `${site.url}/icon.png`,
    description: site.description,
    telephone: site.contact.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.contact.address,
      addressLocality: 'Pune',
      addressRegion: 'Maharashtra',
      postalCode: '411009',
      addressCountry: 'IN',
    },
    sameAs: [site.social.linkedin],
  };
}

/**
 * Factual, B2B-compliant meta description using only public catalog fields.
 * Never includes pricing, stock levels, internal IDs, or consumer efficacy claims.
 */
export function buildProductMetaDescription(product: PublicProductView): string {
  const parts: string[] = [];
  const headline = [product.name, product.strength].filter(Boolean).join(' ').trim();
  if (headline) parts.push(headline);
  if (product.composition.trim()) parts.push(product.composition.trim());
  const formatParts = [product.form, product.packaging].filter((v) => v.trim().length > 0);
  if (formatParts.length > 0) parts.push(formatParts.join(' · '));
  parts.push(`Supplied by ${site.name} for verified B2B pharma partners in India.`);
  return parts.join(' — ').slice(0, 160);
}

/**
 * Product structured data exposing only non-sensitive public catalog fields.
 * Intentionally omits internal IDs, pricing (`offers`), and inventory counts.
 */
export function buildProductJsonLd(product: PublicProductView): Record<string, unknown> {
  const image = toSafePublicImageUrl(product.imageUrls[0]);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: buildProductMetaDescription(product),
    url: buildCanonicalUrl(`/products/${encodeURIComponent(product.slug)}`),
    brand: {
      '@type': 'Brand',
      name: product.manufacturer || site.name,
    },
    ...(product.category.trim() ? { category: product.category.trim() } : {}),
    ...(image ? { image } : {}),
  };
}
