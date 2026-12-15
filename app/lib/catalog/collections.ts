/**
 * Every collection the catalog sorts products into, with the rule that
 * decides membership. This list is the single source for:
 *  - the collection tags (`jbt:c-<handle>`) the classifier adds,
 *  - the smart collections scripts/catalog/setup.ts creates in Shopify
 *    (each has one rule: product tag equals `jbt:c-<handle>`),
 *  - the site menu.
 *
 * A product can match many collections. Fine Jewelry, Sterling Silver and
 * Jewels by Tulz Too never share a product, because every rule below is
 * tied to exactly one line.
 *
 * Imports use explicit .ts paths: the Node scripts in scripts/catalog
 * import this file directly.
 */
import type {ProductAttributes, ProductInput} from './classify.ts';
import {
  TAG_PREFIX,
  attributeTags,
  classifyAttributes,
  metafieldsFor,
} from './classify.ts';

export type CatalogCollection = {
  handle: string;
  title: string;
  matches: (a: ProductAttributes) => boolean;
};

const fine = (a: ProductAttributes) => a.line === 'fine';
const silver = (a: ProductAttributes) => a.line === 'silver';
const too = (a: ProductAttributes) => a.line === 'too';
const hasDiamond = (a: ProductAttributes) => a.diamondOrigin !== null;
const hasGemstone = (a: ProductAttributes) => a.gemstones.length > 0;
const isType = (a: ProductAttributes, ...types: string[]) =>
  types.includes(a.category);
const isRing = (a: ProductAttributes) => isType(a, 'rings');

function collection(
  handle: string,
  title: string,
  matches: (a: ProductAttributes) => boolean,
): CatalogCollection {
  return {handle, title, matches};
}

/* ---------------------------- Fine Jewelry ---------------------------- */

const FINE_DIAMOND = [
  collection('diamond-jewelry', 'Diamond Jewelry', (a) => fine(a) && hasDiamond(a)),
  collection('diamond-rings', 'Diamond Rings', (a) => fine(a) && hasDiamond(a) && isRing(a)),
  collection('diamond-eternity-bands', 'Diamond Eternity Bands', (a) => fine(a) && hasDiamond(a) && isRing(a) && a.eternity),
  collection('diamond-earrings', 'Diamond Earrings', (a) => fine(a) && hasDiamond(a) && isType(a, 'earrings')),
  collection('diamond-studs', 'Diamond Studs', (a) => fine(a) && hasDiamond(a) && a.stud),
  collection('diamond-bracelets', 'Diamond Bracelets', (a) => fine(a) && hasDiamond(a) && isType(a, 'bracelets')),
  collection('diamond-tennis-bracelets', 'Diamond Tennis Bracelets', (a) => fine(a) && hasDiamond(a) && isType(a, 'bracelets') && a.tennis),
  collection('diamond-bangles', 'Diamond Bangles', (a) => fine(a) && hasDiamond(a) && isType(a, 'bangles')),
  collection('diamond-necklaces', 'Diamond Necklaces', (a) => fine(a) && hasDiamond(a) && isType(a, 'necklaces')),
  collection('diamond-tennis-necklaces', 'Diamond Tennis Necklaces', (a) => fine(a) && hasDiamond(a) && isType(a, 'necklaces') && a.tennis),
  collection('diamond-pendants', 'Diamond Pendants', (a) => fine(a) && hasDiamond(a) && a.pendant),
];

/** Plain gold: no diamonds or gemstones (those have their own sections). */
const plainGold = (a: ProductAttributes) =>
  fine(a) && !hasDiamond(a) && !hasGemstone(a);

const FINE_GOLD = [
  collection('solid-gold-jewelry', 'Solid Gold Jewelry', plainGold),
  collection('gold-rings', 'Gold Rings', (a) => plainGold(a) && isRing(a)),
  collection('gold-earrings', 'Gold Earrings', (a) => plainGold(a) && isType(a, 'earrings')),
  collection('gold-chains', 'Gold Chains', (a) => plainGold(a) && a.chain),
  collection('gold-necklaces', 'Gold Necklaces', (a) => plainGold(a) && isType(a, 'necklaces')),
  collection('gold-bracelets', 'Gold Bracelets', (a) => plainGold(a) && isType(a, 'bracelets')),
  collection('gold-bangles', 'Gold Bangles', (a) => plainGold(a) && isType(a, 'bangles')),
  collection('gold-pendants', 'Gold Pendants', (a) => plainGold(a) && a.pendant),
  collection('gold-charms', 'Gold Charms', (a) => plainGold(a) && isType(a, 'charms')),
  collection('gold-anklets', 'Gold Anklets', (a) => plainGold(a) && isType(a, 'anklets')),
];

const fineGem = (a: ProductAttributes) => fine(a) && hasGemstone(a);

const FINE_GEMSTONE = [
  collection('gemstone-jewelry', 'Gemstone Jewelry', fineGem),
  collection('gemstone-rings', 'Gemstone Rings', (a) => fineGem(a) && isRing(a)),
  collection('gemstone-earrings', 'Gemstone Earrings', (a) => fineGem(a) && isType(a, 'earrings')),
  collection('gemstone-bracelets', 'Gemstone Bracelets', (a) => fineGem(a) && isType(a, 'bracelets', 'bangles')),
  collection('gemstone-necklaces', 'Gemstone Necklaces', (a) => fineGem(a) && isType(a, 'necklaces')),
  collection('gemstone-pendants', 'Gemstone Pendants', (a) => fineGem(a) && a.pendant),
  collection('birthstone-jewelry', 'Birthstone Jewelry', (a) => fine(a) && a.birthstone),
  collection('pearl-jewelry', 'Pearl Jewelry', (a) => fine(a) && a.pearl),
];

const fineMens = (a: ProductAttributes) => fine(a) && a.mens;

const FINE_MENS = [
  collection('mens-jewelry', "Men's Jewelry", fineMens),
  collection('mens-rings', "Men's Rings", (a) => fineMens(a) && isRing(a)),
  collection('mens-chains', "Men's Chains", (a) => fineMens(a) && a.chain),
  collection('mens-bracelets', "Men's Bracelets", (a) => fineMens(a) && isType(a, 'bracelets', 'bangles')),
  collection('mens-pendants', "Men's Pendants", (a) => fineMens(a) && a.pendant),
  collection('mens-earrings', "Men's Earrings", (a) => fineMens(a) && isType(a, 'earrings')),
];

/* ------------------------------- Bridal ------------------------------- */

const bridalRing = (a: ProductAttributes) => fine(a) && isRing(a);

const BRIDAL = [
  collection('bridal', 'Bridal', (a) => bridalRing(a) && (a.engagement || a.weddingBand || a.eternity || a.anniversary || a.bridalSet)),
  collection('natural-diamond-engagement-rings', 'Natural Diamond Engagement Rings', (a) => bridalRing(a) && a.engagement && a.diamondOrigin === 'Natural'),
  collection('lab-grown-diamond-engagement-rings', 'Lab-Grown Diamond Engagement Rings', (a) => bridalRing(a) && a.engagement && a.diamondOrigin === 'Lab-Grown'),
  collection('ladies-wedding-bands', "Ladies' Wedding Bands", (a) => bridalRing(a) && a.weddingBand && !a.mens),
  collection('mens-wedding-bands', "Men's Wedding Bands", (a) => bridalRing(a) && a.weddingBand && a.mens),
  collection('eternity-bands', 'Eternity Bands', (a) => bridalRing(a) && a.eternity),
  collection('anniversary-bands', 'Anniversary Bands', (a) => bridalRing(a) && a.anniversary),
  collection('bridal-sets', 'Bridal Sets', (a) => bridalRing(a) && a.bridalSet),
];

/* --------------------------- Sterling Silver -------------------------- */

const SILVER = [
  collection('sterling-silver', 'Sterling Silver', silver),
  collection('sterling-silver-rings', 'Sterling Silver Rings', (a) => silver(a) && isRing(a)),
  collection('sterling-silver-earrings', 'Sterling Silver Earrings', (a) => silver(a) && isType(a, 'earrings')),
  collection('sterling-silver-bracelets', 'Sterling Silver Bracelets', (a) => silver(a) && isType(a, 'bracelets')),
  collection('sterling-silver-bangles', 'Sterling Silver Bangles', (a) => silver(a) && isType(a, 'bangles')),
  collection('sterling-silver-necklaces', 'Sterling Silver Necklaces', (a) => silver(a) && isType(a, 'necklaces')),
  collection('sterling-silver-chains', 'Sterling Silver Chains', (a) => silver(a) && a.chain),
  collection('sterling-silver-pendants', 'Sterling Silver Pendants', (a) => silver(a) && a.pendant),
  collection('sterling-silver-charms', 'Sterling Silver Charms', (a) => silver(a) && isType(a, 'charms')),
  collection('sterling-silver-anklets', 'Sterling Silver Anklets', (a) => silver(a) && isType(a, 'anklets')),
];

/* ------------------ Jewels by Tulz Too (gold-layered) ----------------- */
// Handles keep the existing gold-layered-plus prefix (user decision).

const TOO = [
  collection('gold-layered-plus', 'Jewels by Tulz Too', too),
  collection('gold-layered-plus-rings', 'Jewels by Tulz Too Rings', (a) => too(a) && isRing(a)),
  collection('gold-layered-plus-earrings', 'Jewels by Tulz Too Earrings', (a) => too(a) && isType(a, 'earrings')),
  collection('gold-layered-plus-studs', 'Jewels by Tulz Too Studs', (a) => too(a) && a.stud),
  collection('gold-layered-plus-hoops-huggies', 'Jewels by Tulz Too Hoops & Huggies', (a) => too(a) && a.hoopHuggie),
  collection('gold-layered-plus-necklaces', 'Jewels by Tulz Too Necklaces', (a) => too(a) && isType(a, 'necklaces')),
  collection('gold-layered-plus-chains', 'Jewels by Tulz Too Chains', (a) => too(a) && a.chain),
  collection('gold-layered-plus-pendants', 'Jewels by Tulz Too Pendants', (a) => too(a) && a.pendant),
  collection('gold-layered-plus-bracelets', 'Jewels by Tulz Too Bracelets', (a) => too(a) && isType(a, 'bracelets')),
  collection('gold-layered-plus-bangles-cuffs', 'Jewels by Tulz Too Bangles & Cuffs', (a) => too(a) && (isType(a, 'bangles') || a.cuff)),
  collection('gold-layered-plus-charms', 'Jewels by Tulz Too Charms', (a) => too(a) && isType(a, 'charms')),
  collection('gold-layered-plus-anklets', 'Jewels by Tulz Too Anklets', (a) => too(a) && isType(a, 'anklets')),
  collection('gold-layered-plus-jewelry-sets', 'Jewels by Tulz Too Jewelry Sets', (a) => too(a) && isType(a, 'jewelry-sets')),
];

export const CATALOG_COLLECTIONS: CatalogCollection[] = [
  collection('fine-jewelry', 'Fine Jewelry', fine),
  ...FINE_DIAMOND,
  ...FINE_GOLD,
  ...FINE_GEMSTONE,
  ...FINE_MENS,
  ...BRIDAL,
  ...SILVER,
  ...TOO,
];

export const collectionTag = (handle: string) => `${TAG_PREFIX}c-${handle}`;

export type Classification = {
  attributes: ProductAttributes;
  /** Every jbt: tag the product should carry (attribute + collection tags). */
  tags: string[];
  collections: string[];
  metafields: ReturnType<typeof metafieldsFor>;
};

export function classifyProduct(product: ProductInput): Classification {
  const attributes = classifyAttributes(product);
  const collections = CATALOG_COLLECTIONS.filter((c) =>
    c.matches(attributes),
  ).map((c) => c.handle);
  return {
    attributes,
    collections,
    tags: [...attributeTags(attributes), ...collections.map(collectionTag)],
    metafields: metafieldsFor(attributes),
  };
}
