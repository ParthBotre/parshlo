import { type PublicProductView } from '@parshlo/types';
import { describe, expect, it } from 'vitest';

import {
  extractCatalogCategories,
  filterAndSortPublicProducts,
  summarizeProductForms,
} from '../public-catalog';

function makeProduct(slug: string, overrides: Partial<PublicProductView> = {}): PublicProductView {
  return {
    id: slug,
    slug,
    name: slug.toUpperCase(),
    composition: 'Paracetamol 500mg',
    strength: '500mg',
    form: 'TABLET',
    packaging: '10x10 Blister',
    description: 'Description',
    category: 'Catalog',
    manufacturer: 'Parshlo',
    imageUrls: [],
    prescriptionRequired: true,
    scheduleDrug: 'NONE',
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('public-catalog helpers', () => {
  const sample = [
    makeProduct('apogest-sr-300', {
      name: 'APOGEST SR 300',
      composition: 'Progesterone 300mg',
      form: 'TABLET',
      category: 'Gynae',
      prescriptionRequired: true,
    }),
    makeProduct('protilo-dm', {
      name: 'PROTILO DM',
      composition: 'Whey Protein',
      form: 'POWDER',
      category: 'Nutrition',
      prescriptionRequired: false,
    }),
    makeProduct('calonest-plus-cap', {
      name: 'CALONEST PLUS',
      composition: 'Calcium Citrate + D3',
      form: 'CAPSULE',
      category: 'Bone & Joint',
      prescriptionRequired: false,
    }),
  ];

  it('summarizes forms sorted by count descending', () => {
    const withExtraTablet = [
      ...sample,
      makeProduct('ovaborn-xt', { form: 'TABLET', category: 'Gynae' }),
    ];
    const summary = summarizeProductForms(withExtraTablet);
    expect(summary[0]).toMatchObject({ form: 'TABLET', pluralLabel: 'Tablets', count: 2 });
    expect(summary).toHaveLength(3);
  });

  it('extracts sorted unique categories', () => {
    expect(extractCatalogCategories(sample)).toEqual(['Bone & Joint', 'Gynae', 'Nutrition']);
  });

  it('filters by query (name or composition), form, category, and rxOnly', () => {
    expect(
      filterAndSortPublicProducts(sample, {
        query: 'progesterone',
        form: 'ALL',
        category: 'ALL',
        rxOnly: false,
        sort: 'name-asc',
      }).map((p) => p.slug),
    ).toEqual(['apogest-sr-300']);

    expect(
      filterAndSortPublicProducts(sample, {
        query: '',
        form: 'POWDER',
        category: 'ALL',
        rxOnly: false,
        sort: 'name-asc',
      }).map((p) => p.slug),
    ).toEqual(['protilo-dm']);

    expect(
      filterAndSortPublicProducts(sample, {
        query: '',
        form: 'ALL',
        category: 'ALL',
        rxOnly: true,
        sort: 'name-asc',
      }).map((p) => p.slug),
    ).toEqual(['apogest-sr-300']);
  });

  it('sorts featured, A-Z, and Z-A properly', () => {
    expect(
      filterAndSortPublicProducts(sample, {
        query: '',
        form: 'ALL',
        category: 'ALL',
        rxOnly: false,
        sort: 'featured',
      }).map((p) => p.slug),
    ).toEqual(['apogest-sr-300', 'calonest-plus-cap', 'protilo-dm']);

    expect(
      filterAndSortPublicProducts(sample, {
        query: '',
        form: 'ALL',
        category: 'ALL',
        rxOnly: false,
        sort: 'name-desc',
      }).map((p) => p.slug),
    ).toEqual(['protilo-dm', 'calonest-plus-cap', 'apogest-sr-300']);
  });
});
