import { type PublicProductView } from '@parshlo/types';
import { describe, expect, it } from 'vitest';

import {
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildProductJsonLd,
  buildProductMetaDescription,
  isPubliclyCuratedSlug,
  serializeJsonLd,
} from '../seo';

function makeProduct(overrides: Partial<PublicProductView> = {}): PublicProductView {
  return {
    id: 'internal-db-id-123',
    slug: 'niddydro-10',
    name: 'NIDDYDRO - 10',
    composition: 'Dydrogesterone 10 mg',
    strength: '10 mg',
    form: 'TABLET',
    packaging: '10x10 Blister',
    description: 'Prescription tablet',
    category: 'Gynae',
    manufacturer: 'Parshlo',
    imageUrls: ['https://api.parshlo.com/v1/product-images/img-1'],
    prescriptionRequired: true,
    scheduleDrug: 'SCHEDULE_H',
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('seo helpers', () => {
  it('escapes dangerous characters in JSON-LD output', () => {
    const output = serializeJsonLd({
      name: 'Test </script><script>alert(1)</script> & more\u2028\u2029',
    });
    expect(output).not.toContain('</script>');
    expect(output).not.toContain('<');
    expect(output).not.toContain('>');
    expect(output).not.toContain('&');
    expect(output).toContain('\\u003c/script\\u003e');
    expect(output).toContain('\\u0026');
    expect(output).toContain('\\u2028');
    expect(output).toContain('\\u2029');
  });

  it('builds canonical URLs anchored to parshlo.com', () => {
    expect(buildCanonicalUrl('/products/niddydro-10')).toBe(
      'https://parshlo.com/products/niddydro-10',
    );
    expect(buildCanonicalUrl('about')).toBe('https://parshlo.com/about');
  });

  it('omits raw email from Organization JSON-LD', () => {
    const org = buildOrganizationJsonLd();
    expect(org['@type']).toBe('Organization');
    expect(org.name).toBe('Parshlo');
    expect(org.url).toBe('https://parshlo.com');
    expect(org).not.toHaveProperty('email');
  });

  it('omits internal IDs, pricing, and unsafe image schemes from Product JSON-LD', () => {
    const safe = buildProductJsonLd(makeProduct());
    expect(safe).not.toHaveProperty('id');
    expect(safe).not.toHaveProperty('sku');
    expect(safe).not.toHaveProperty('offers');
    expect(safe.image).toBe('https://api.parshlo.com/v1/product-images/img-1');

    const unsafe = buildProductJsonLd(makeProduct({ imageUrls: ['javascript:alert(1)'] }));
    expect(unsafe).not.toHaveProperty('image');

    const httpOnly = buildProductJsonLd(
      makeProduct({ imageUrls: ['http://insecure.example/img.png'] }),
    );
    expect(httpOnly).not.toHaveProperty('image');
  });

  it('builds concise public-only product meta descriptions using verified compositions', () => {
    const desc = buildProductMetaDescription(makeProduct({ composition: 'DYDROGESTERON' }));
    expect(desc).toContain('NIDDYDRO - 10');
    expect(desc).toContain('Dydrogesterone Tablets IP 10 mg');
    expect(desc).not.toContain('DYDROGESTERON');
    expect(desc).toContain('Parshlo');
    expect(desc.length).toBeLessThanOrEqual(160);
    expect(desc).not.toContain('internal-db-id-123');
  });

  it('allows indexing only for the 8 curated public slugs', () => {
    expect(isPubliclyCuratedSlug('niddydro-10')).toBe(true);
    expect(isPubliclyCuratedSlug('rgnest')).toBe(true);
    expect(isPubliclyCuratedSlug('protilo-dm')).toBe(false);
    expect(isPubliclyCuratedSlug('other-hidden-product')).toBe(false);
  });
});
