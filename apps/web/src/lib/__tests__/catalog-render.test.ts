import { type PublicProductView } from '@parshlo/types';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PublicCatalogGrid } from '@/components/catalog/public-catalog-grid';

Object.assign(globalThis, { React });

function makeProduct(
  slug: string,
  name: string,
  form: PublicProductView['form'],
): PublicProductView {
  return {
    id: slug,
    slug,
    name,
    composition: `${name} composition`,
    strength: '100mg',
    form,
    packaging: '10x10 Blister',
    description: `${name} description`,
    category: 'Gynae',
    manufacturer: 'Parshlo',
    imageUrls: [],
    prescriptionRequired: true,
    scheduleDrug: 'NONE',
    status: 'ACTIVE',
  };
}

describe('PublicCatalogGrid SSR', () => {
  it('renders search, form filter chips, and active product cards', () => {
    const html = renderToStaticMarkup(
      React.createElement(PublicCatalogGrid, {
        products: [
          makeProduct('apogest-sr-300', 'APOGEST SR 300', 'TABLET'),
          makeProduct('protilo-dm', 'PROTILO DM', 'POWDER'),
        ],
      }),
    );

    expect(html).toContain('Search products');
    expect(html).toContain('All forms');
    expect(html).toContain('Tablets');
    expect(html).toContain('Powders');
    expect(html).toContain('APOGEST SR 300');
    expect(html).toContain('PROTILO DM');
    expect(html).toContain('Showing all 2 active products');
  });
});
