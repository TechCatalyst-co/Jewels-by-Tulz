/**
 * The site's main menu, following the client's structure. Collection links
 * point at the handles in collections.ts; links to collections that have
 * no products are hidden by the header until stock arrives.
 */

export type MenuLink = {
  label: string;
  to: string;
  /** Collection handle; the link is hidden while that collection is empty. */
  collection?: string;
};

export type MenuColumn = {
  heading: string;
  /** Where the column heading links to, if anywhere. */
  to?: string;
  collection?: string;
  links: MenuLink[];
};

export type MenuItem = {
  label: string;
  to: string;
  collection?: string;
  /** Mega-menu columns. No columns: a plain link. */
  columns?: MenuColumn[];
};

const c = (label: string, handle: string): MenuLink => ({
  label,
  to: `/collections/${handle}`,
  collection: handle,
});

/** Same price parameters the collection filter panel uses. */
const priceLink = (label: string, min?: number, max?: number): MenuLink => {
  const params = new URLSearchParams();
  if (min !== undefined) params.set('filter.v.price.gte', String(min));
  if (max !== undefined) params.set('filter.v.price.lte', String(max));
  return {label, to: `/collections/all?${params.toString()}`};
};

/** Shown as an extra column under Fine Jewelry and Jewels by Tulz Too. */
export const ADDITIONAL_COLLECTIONS: MenuColumn = {
  heading: 'Featured',
  links: [
    {label: 'New Arrivals', to: '/collections/all?sort_by=created-descending'},
    c('Best Sellers', 'best-sellers'),
    c('Gifts', 'holiday-gifts'),
  ],
};

export const SHOP_BY_PRICE: MenuColumn = {
  heading: 'Shop by Price',
  links: [
    priceLink('Under $100', undefined, 100),
    priceLink('$100 to $250', 100, 250),
    priceLink('$250 to $500', 250, 500),
    priceLink('$500 to $1,000', 500, 1000),
    priceLink('$1,000 and up', 1000),
  ],
};

export const SITE_MENU: MenuItem[] = [
  {label: 'Home', to: '/'},
  {
    label: 'Fine Jewelry',
    to: '/collections/fine-jewelry',
    collection: 'fine-jewelry',
    columns: [
      {
        heading: 'Diamond Jewelry',
        to: '/collections/diamond-jewelry',
        collection: 'diamond-jewelry',
        links: [
          c('Diamond Rings', 'diamond-rings'),
          c('Diamond Eternity Bands', 'diamond-eternity-bands'),
          c('Diamond Earrings', 'diamond-earrings'),
          c('Diamond Studs', 'diamond-studs'),
          c('Diamond Bracelets', 'diamond-bracelets'),
          c('Diamond Tennis Bracelets', 'diamond-tennis-bracelets'),
          c('Diamond Bangles', 'diamond-bangles'),
          c('Diamond Necklaces', 'diamond-necklaces'),
          c('Diamond Tennis Necklaces', 'diamond-tennis-necklaces'),
          c('Diamond Pendants', 'diamond-pendants'),
        ],
      },
      {
        heading: 'Solid Gold Jewelry',
        to: '/collections/solid-gold-jewelry',
        collection: 'solid-gold-jewelry',
        links: [
          c('Gold Rings', 'gold-rings'),
          c('Gold Earrings', 'gold-earrings'),
          c('Gold Chains', 'gold-chains'),
          c('Gold Necklaces', 'gold-necklaces'),
          c('Gold Bracelets', 'gold-bracelets'),
          c('Gold Bangles', 'gold-bangles'),
          c('Gold Pendants', 'gold-pendants'),
          c('Gold Charms', 'gold-charms'),
          c('Gold Anklets', 'gold-anklets'),
        ],
      },
      {
        heading: 'Gemstone Jewelry',
        to: '/collections/gemstone-jewelry',
        collection: 'gemstone-jewelry',
        links: [
          c('Gemstone Rings', 'gemstone-rings'),
          c('Gemstone Earrings', 'gemstone-earrings'),
          c('Gemstone Bracelets', 'gemstone-bracelets'),
          c('Gemstone Necklaces', 'gemstone-necklaces'),
          c('Gemstone Pendants', 'gemstone-pendants'),
          c('Birthstone Jewelry', 'birthstone-jewelry'),
          c('Pearl Jewelry', 'pearl-jewelry'),
        ],
      },
      {
        heading: "Men's Jewelry",
        to: '/collections/mens-jewelry',
        collection: 'mens-jewelry',
        links: [
          c('Rings', 'mens-rings'),
          c('Chains', 'mens-chains'),
          c('Bracelets', 'mens-bracelets'),
          c('Pendants', 'mens-pendants'),
          c('Earrings', 'mens-earrings'),
        ],
      },
      ADDITIONAL_COLLECTIONS,
    ],
  },
  {
    label: 'Bridal',
    to: '/collections/bridal',
    collection: 'bridal',
    columns: [
      {
        heading: 'Bridal',
        links: [
          c('Natural Diamond Engagement Rings', 'natural-diamond-engagement-rings'),
          c('Lab-Grown Diamond Engagement Rings', 'lab-grown-diamond-engagement-rings'),
          c("Ladies' Wedding Bands", 'ladies-wedding-bands'),
          c("Men's Wedding Bands", 'mens-wedding-bands'),
          c('Eternity Bands', 'eternity-bands'),
          c('Anniversary Bands', 'anniversary-bands'),
          c('Bridal Sets', 'bridal-sets'),
        ],
      },
    ],
  },
  {
    label: 'Sterling Silver',
    to: '/collections/sterling-silver',
    collection: 'sterling-silver',
    columns: [
      {
        heading: 'Sterling Silver',
        links: [
          c('Rings', 'sterling-silver-rings'),
          c('Earrings', 'sterling-silver-earrings'),
          c('Bracelets', 'sterling-silver-bracelets'),
          c('Bangles', 'sterling-silver-bangles'),
          c('Necklaces', 'sterling-silver-necklaces'),
          c('Chains', 'sterling-silver-chains'),
          c('Pendants', 'sterling-silver-pendants'),
          c('Charms', 'sterling-silver-charms'),
          c('Anklets', 'sterling-silver-anklets'),
        ],
      },
    ],
  },
  {
    label: 'Jewels by Tulz Too',
    to: '/collections/gold-layered-plus',
    collection: 'gold-layered-plus',
    columns: [
      {
        heading: 'Jewels by Tulz Too',
        links: [
          c('Shop All', 'gold-layered-plus'),
          c('Rings', 'gold-layered-plus-rings'),
          c('Earrings', 'gold-layered-plus-earrings'),
          c('Studs', 'gold-layered-plus-studs'),
          c('Hoops & Huggies', 'gold-layered-plus-hoops-huggies'),
          c('Necklaces', 'gold-layered-plus-necklaces'),
          c('Chains', 'gold-layered-plus-chains'),
          c('Pendants', 'gold-layered-plus-pendants'),
          c('Bracelets', 'gold-layered-plus-bracelets'),
          c('Bangles & Cuffs', 'gold-layered-plus-bangles-cuffs'),
          c('Charms', 'gold-layered-plus-charms'),
          c('Anklets', 'gold-layered-plus-anklets'),
          c('Jewelry Sets', 'gold-layered-plus-jewelry-sets'),
        ],
      },
      ADDITIONAL_COLLECTIONS,
      SHOP_BY_PRICE,
    ],
  },
  {
    label: 'Custom Jewelry',
    to: '/custom-jewelry',
    columns: [
      {
        heading: 'Custom Jewelry',
        links: [
          {label: 'Custom Engagement Rings', to: '/custom-jewelry#engagement-rings'},
          {label: 'Custom Fine Jewelry', to: '/custom-jewelry#fine-jewelry'},
          {label: 'Jewelry Redesign', to: '/custom-jewelry#redesign'},
          {label: 'Request a Consultation', to: '/custom-jewelry#consultation'},
        ],
      },
    ],
  },
  {label: 'About Us', to: '/about'},
  {label: 'Contact Us', to: '/contact'},
];

/** Every collection handle the menu links to (for the non-empty check). */
export const MENU_COLLECTION_HANDLES = [
  ...new Set(
    SITE_MENU.flatMap((item) => [
      item.collection,
      ...(item.columns ?? []).flatMap((col) => [
        col.collection,
        ...col.links.map((l) => l.collection),
      ]),
    ]).filter((handle): handle is string => Boolean(handle)),
  ),
];

/** Drops links (and then empty columns) whose collection has no products. */
export function visibleMenu(nonEmpty: Set<string> | null): MenuItem[] {
  // Unknown (query failed): show everything rather than hide the menu.
  if (!nonEmpty) return SITE_MENU;
  const show = (handle?: string) => !handle || nonEmpty.has(handle);
  return SITE_MENU.filter((item) => show(item.collection)).map((item) => ({
    ...item,
    columns: item.columns
      ?.map((col) => ({
        ...col,
        to: show(col.collection) ? col.to : undefined,
        links: col.links.filter((l) => show(l.collection)),
      }))
      .filter((col) => col.links.length > 0),
  }));
}

export type CategoryGroup = {
  /** Group heading, e.g. "Diamond Jewelry". Omitted on single-group pages. */
  heading?: string;
  /** "View all" target for the group, when it has its own collection. */
  to?: string;
  links: (MenuLink & {collection: string})[];
};

const NON_CATEGORY_COLUMNS = new Set([
  ADDITIONAL_COLLECTIONS.heading,
  SHOP_BY_PRICE.heading,
]);

const categoryLinks = (links: MenuLink[], pageHandle: string) =>
  links.filter(
    (link): link is MenuLink & {collection: string} =>
      Boolean(link.collection) && link.collection !== pageHandle,
  );

/**
 * The categories a collection page shows as photo tiles, taken from the
 * menu so the page and the menu never disagree.
 *  - A line page (Fine Jewelry, Sterling Silver, ...) gets its menu columns.
 *  - A group page (Diamond Jewelry, ...) gets that column's links.
 *  - Any other collection gets none.
 */
export function categoryGroupsFor(handle: string): CategoryGroup[] {
  const item = SITE_MENU.find((i) => i.collection === handle);
  if (item?.columns) {
    const columns = item.columns.filter(
      (col) => !NON_CATEGORY_COLUMNS.has(col.heading),
    );
    const single = columns.length === 1;
    return columns
      .map((col) => ({
        heading: single ? undefined : col.heading,
        to: single ? undefined : col.to,
        links: categoryLinks(col.links, handle),
      }))
      .filter((group) => group.links.length > 0);
  }

  for (const menuItem of SITE_MENU) {
    const column = menuItem.columns?.find((col) => col.collection === handle);
    if (column) {
      const links = categoryLinks(column.links, handle);
      return links.length ? [{links}] : [];
    }
  }
  return [];
}
