import { type PublicProductView } from '@parshlo/types';
import { describe, expect, it } from 'vitest';

import {
  getPublicProductPackaging,
  PUBLIC_VISIBLE_PRODUCT_SLUGS,
  selectOrderedPublicProducts,
} from '../featured-products';
import { filterAndSortPublicProducts } from '../public-catalog';

function product(
  slug: string,
  status: PublicProductView['status'] = 'ACTIVE',
  createdAt?: string,
): PublicProductView {
  return {
    id: slug,
    slug,
    name: slug.toUpperCase(),
    composition: '',
    strength: '',
    form: 'TABLET',
    packaging: '',
    description: '',
    category: 'Gynae',
    manufacturer: 'Parshlo',
    imageUrls: [],
    prescriptionRequired: true,
    scheduleDrug: 'NONE',
    status,
    createdAt,
  };
}

describe('selectOrderedPublicProducts', () => {
  it('keeps only the 8 curated active products in the exact configured order', () => {
    const input = [
      product('rgnest', 'ACTIVE', '2026-12-01T00:00:00.000Z'),
      product('other-product', 'ACTIVE', '2026-12-20T00:00:00.000Z'),
      product('protilo-dm', 'ACTIVE', '2026-12-19T00:00:00.000Z'),
      product('ovaborn-xt', 'ACTIVE', '2026-10-01T00:00:00.000Z'),
      product('apogest-sr-300', 'ACTIVE', '2026-11-01T00:00:00.000Z'),
      product('niddydro-10', 'ACTIVE', '2026-01-01T00:00:00.000Z'),
      product('fertinest-f', 'ACTIVE', '2026-05-01T00:00:00.000Z'),
      product('ovaborn', 'ACTIVE', '2026-06-01T00:00:00.000Z'),
      product('apogest-sr-200', 'ACTIVE', '2026-03-01T00:00:00.000Z'),
      product('niddydro-20-mg', 'ACTIVE', '2026-02-01T00:00:00.000Z'),
    ];

    expect(selectOrderedPublicProducts(input).map((item) => item.slug)).toEqual([
      'niddydro-10',
      'niddydro-20-mg',
      'apogest-sr-200',
      'apogest-sr-300',
      'ovaborn',
      'ovaborn-xt',
      'fertinest-f',
      'rgnest',
    ]);
    expect(PUBLIC_VISIBLE_PRODUCT_SLUGS).toHaveLength(8);
  });

  it('excludes curated slugs that are not ACTIVE', () => {
    const input = [product('niddydro-10', 'ACTIVE'), product('rgnest', 'DRAFT')];
    expect(selectOrderedPublicProducts(input).map((item) => item.slug)).toEqual(['niddydro-10']);
  });

  it('preserves caller order in filterAndSortPublicProducts when preserveFeaturedOrder is true', () => {
    const ordered = selectOrderedPublicProducts([
      product('rgnest', 'ACTIVE', '2026-12-01T00:00:00.000Z'),
      product('niddydro-10', 'ACTIVE', '2026-01-01T00:00:00.000Z'),
    ]);

    expect(
      filterAndSortPublicProducts(ordered, {
        query: '',
        form: 'ALL',
        category: 'ALL',
        rxOnly: false,
        sort: 'featured',
        preserveFeaturedOrder: true,
      }).map((item) => item.slug),
    ).toEqual(['niddydro-10', 'rgnest']);
  });

  it('uses verified packaging override for ovaborn on public UI', () => {
    expect(getPublicProductPackaging({ slug: 'ovaborn', packaging: '1*15' })).toBe(
      '10x1x10 Tablets',
    );
    expect(getPublicProductPackaging({ slug: 'niddydro-10', packaging: '1 * 10' })).toBe('1 * 10');
  });
});
