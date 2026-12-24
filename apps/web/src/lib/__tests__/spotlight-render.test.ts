import { type PublicProductView } from '@parshlo/types';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { HomeShowcase } from '@/components/home-showcase';
import { ProtiloShowcase } from '@/components/protilo-showcase';

Object.assign(globalThis, { React });

function makeProduct(slug: string, name: string): PublicProductView {
  return {
    id: slug,
    slug,
    name,
    composition: `${name} Composition`,
    strength: '100mg',
    form: 'TABLET',
    packaging: '10x10 Blister',
    description: `${name} description`,
    category: 'Gynae',
    manufacturer: 'Parshlo',
    imageUrls: [],
    prescriptionRequired: true,
    scheduleDrug: 'SCHEDULE_H',
    status: 'ACTIVE',
  };
}

describe('HomeShowcase SSR', () => {
  it('renders the 3D spotlight slideshow with controls and product details', () => {
    const html = renderToStaticMarkup(
      React.createElement(HomeShowcase, {
        spotlight: [
          makeProduct('apogest-sr-300', 'Apogest SR 300'),
          makeProduct('ovaborn-xt', 'Ovaborn XT'),
          makeProduct('niddydro-20-mg', 'Niddydro 20 mg'),
        ],
        productCount: 52,
      }),
    );

    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('Product Spotlight');
    expect(html).toContain('01 / 03');
    expect(html).toContain('Apogest SR 300');
    expect(html).toContain('Previous product');
    expect(html).toContain('Next product');
    expect(html).toContain('Pause spotlight slideshow');
    expect(html).toContain('Browse all 52 products');
  });

  it('renders a clean fallback when the product list is empty', () => {
    const html = renderToStaticMarkup(
      React.createElement(HomeShowcase, {
        spotlight: [],
        productCount: 0,
      }),
    );

    expect(html).toContain('Product Spotlight');
    expect(html).toContain('Explore the Parshlo portfolio.');
    expect(html).toContain('View all products');
  });
});

describe('ProtiloShowcase SSR', () => {
  it('renders the Protilo 3D spotlight and variant filter grid', () => {
    const html = renderToStaticMarkup(
      React.createElement(ProtiloShowcase, {
        products: [
          {
            ...makeProduct('protilo-dm', 'PROTILO® - DM 400 GM POWDER (CHOCOLATE)'),
            form: 'POWDER',
            packaging: '400g Jar',
          },
          {
            ...makeProduct('protilo-sf-kesar', 'PROTILO® - SF 200 GM POWDER (KESAR)'),
            form: 'POWDER',
            packaging: '200g Jar',
          },
        ],
      }),
    );

    expect(html).toContain('Protilo Spotlight');
    expect(html).toContain('01 / 02');
    expect(html).toContain('Find your Protilo.');
    expect(html).toContain('All variants');
    expect(html).toContain('Protilo DM');
    expect(html).toContain('Protilo SF');
  });
});
