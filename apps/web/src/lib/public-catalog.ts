import { type ProductForm, type PublicProductView } from '@parshlo/types';

import { getPublicProductComposition, getPublicProductPackaging } from '@/lib/featured-products';
import { latestProducts } from '@/lib/latest-products';

export type CatalogSortOption = 'featured' | 'name-asc' | 'name-desc';

export interface FormSummary {
  form: ProductForm;
  label: string;
  pluralLabel: string;
  count: number;
}

export interface PublicCatalogFilterOptions {
  query: string;
  form: ProductForm | 'ALL';
  category: string;
  rxOnly: boolean;
  sort: CatalogSortOption;
  preserveFeaturedOrder?: boolean;
}

const FORM_METADATA: Record<ProductForm, { label: string; pluralLabel: string }> = {
  TABLET: { label: 'Tablet', pluralLabel: 'Tablets' },
  CAPSULE: { label: 'Capsule', pluralLabel: 'Capsules' },
  SYRUP: { label: 'Syrup', pluralLabel: 'Syrups' },
  SUSPENSION: { label: 'Suspension', pluralLabel: 'Suspensions' },
  INJECTION: { label: 'Injection', pluralLabel: 'Injections' },
  OINTMENT: { label: 'Ointment', pluralLabel: 'Ointments' },
  CREAM: { label: 'Cream', pluralLabel: 'Creams' },
  GEL: { label: 'Gel', pluralLabel: 'Gels' },
  DROPS: { label: 'Drops', pluralLabel: 'Drops' },
  INHALER: { label: 'Inhaler', pluralLabel: 'Inhalers' },
  POWDER: { label: 'Powder', pluralLabel: 'Powders' },
  SACHET: { label: 'Sachet', pluralLabel: 'Sachets' },
  OTHER: { label: 'Spray & Other', pluralLabel: 'Sprays & Other' },
};

export function formatProductForm(form: ProductForm): string {
  return FORM_METADATA[form].label;
}

export function summarizeProductForms(products: PublicProductView[]): FormSummary[] {
  const counts = new Map<ProductForm, number>();
  for (const product of products) {
    counts.set(product.form, (counts.get(product.form) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([form, count]) => ({
      form,
      label: FORM_METADATA[form].label,
      pluralLabel: FORM_METADATA[form].pluralLabel,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function extractCatalogCategories(products: PublicProductView[]): string[] {
  const set = new Set<string>();
  for (const product of products) {
    if (product.category.trim()) {
      set.add(product.category);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterAndSortPublicProducts(
  products: PublicProductView[],
  options: PublicCatalogFilterOptions,
): PublicProductView[] {
  const needle = options.query.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (options.form !== 'ALL' && product.form !== options.form) {
      return false;
    }
    if (options.category !== 'ALL' && product.category !== options.category) {
      return false;
    }
    if (options.rxOnly && !product.prescriptionRequired) {
      return false;
    }
    if (needle.length > 0) {
      const composition = getPublicProductComposition(product);
      const packaging = getPublicProductPackaging(product);
      const haystack =
        `${product.name} ${composition} ${product.category} ${packaging} ${formatProductForm(product.form)}`.toLowerCase();
      if (!haystack.includes(needle)) {
        return false;
      }
    }
    return true;
  });

  if (options.sort === 'featured') {
    return options.preserveFeaturedOrder ? filtered : latestProducts(filtered, filtered.length);
  }

  return [...filtered].sort((a, b) =>
    options.sort === 'name-desc' ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name),
  );
}
