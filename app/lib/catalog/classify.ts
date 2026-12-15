/**
 * Product classifier for the Jewels by Tulz catalog.
 *
 * Reads a product's vendor, type, title and options and decides:
 *  - which product line it belongs to (Fine Jewelry, Sterling Silver,
 *    Jewels by Tulz Too),
 *  - its metal, diamonds, stones and style,
 *  - the filter values stored as product metafields.
 *
 * The same function runs in the one-off backfill script and in the
 * products/create + products/update webhook, so imported products are
 * always sorted the same way.
 *
 * Keep this file free of runtime imports: the Node scripts in
 * scripts/catalog import it directly.
 */

export const TAG_PREFIX = 'jbt:';

export type ProductLine = 'fine' | 'silver' | 'too';

export type MetalType =
  | 'Solid Gold'
  | 'Sterling Silver'
  | 'Gold-Plated Sterling Silver'
  | 'Gold-Layered';

export type ProductInput = {
  vendor: string;
  productType: string;
  title: string;
  /**
   * Plain-text description. Consulted only when the title is silent: no
   * karat, no carat weight, or only an outline phrase like "Diamond Shape".
   */
  description?: string;
  options?: {name: string; values: string[]}[];
};

export type ProductAttributes = {
  line: ProductLine | null;
  /** Why the product could not be placed in a line, if it could not. */
  reviewReason: string | null;
  metal: MetalType | null;
  goldPurity: '10K' | '14K' | '18K' | null;
  metalColor: string | null;
  /** Normalized product type, e.g. "rings", "jewelry-sets". */
  category: string;
  diamondOrigin: 'Natural' | 'Lab-Grown' | null;
  diamondShape: string | null;
  caratWeight: string | null;
  gemstones: string[];
  pearl: boolean;
  birthstone: boolean;
  moissanite: boolean;
  cubicZirconia: boolean;
  mens: boolean;
  engagement: boolean;
  weddingBand: boolean;
  eternity: boolean;
  anniversary: boolean;
  bridalSet: boolean;
  tennis: boolean;
  stud: boolean;
  hoopHuggie: boolean;
  cuff: boolean;
  chain: boolean;
  pendant: boolean;
};

export type MetafieldValues = {
  metal_type?: string;
  gold_purity?: string;
  metal_color?: string;
  diamond_origin?: string;
  diamond_shape?: string;
  carat_weight?: string;
  gemstone_type?: string[];
};

const RCJ_VENDORS = ['rcj'];
const TOO_VENDORS = ['my store', 'branvas'];

const GEMSTONES: [RegExp, string][] = [
  [/\bblack sapphires?\b/, 'Black Sapphire'],
  [/\bsapphires?\b/, 'Sapphire'],
  [/\brub(y|ies)\b/, 'Ruby'],
  // "Emerald Cut" / "Emerald Shape" is a diamond shape, not an emerald.
  [/\bemeralds?\b(?![- ]?(cut|shape))/, 'Emerald'],
  [/\btopaz\b/, 'Topaz'],
  [/\bamethysts?\b/, 'Amethyst'],
  [/\bgarnets?\b/, 'Garnet'],
  [/\bopals?\b/, 'Opal'],
  [/\btanzanites?\b/, 'Tanzanite'],
  [/\bperidots?\b/, 'Peridot'],
  [/\baquamarines?\b/, 'Aquamarine'],
  [/\bcitrines?\b/, 'Citrine'],
  [/\bonyx\b/, 'Onyx'],
  [/\bturquoise\b/, 'Turquoise'],
  [/\bjade\b/, 'Jade'],
  [/\bmorganites?\b/, 'Morganite'],
  [/\bpearls?\b/, 'Pearl'],
];

const SHAPES = [
  'round',
  'princess',
  'oval',
  'cushion',
  'radiant',
  'emerald',
  'pear',
  'marquise',
  'heart',
  'asscher',
];

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** "1 1/8" -> 1.125, "1/2" -> 0.5, ".05" -> 0.05, "6" -> 6 */
export function parseCarat(raw: string): number | null {
  const text = raw.trim();
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const decimal = Number(text);
  return Number.isFinite(decimal) && text !== '' ? decimal : null;
}

export function caratBucket(weight: number) {
  if (weight < 0.25) return 'Under 1/4 ct';
  if (weight < 0.5) return '1/4 to 1/2 ct';
  if (weight < 1) return '1/2 to 1 ct';
  if (weight < 2) return '1 to 2 ct';
  return '2 ct and over';
}

function findCarat(title: string): number | null {
  const match = title.match(
    /\(?\s*((?:\d+\s+)?\d+\/\d+|\d*\.\d+|\d+)\s*(?:cttw|cctw|ctw|ct\.?\s?t\.?w\.?|carats?|ct)\b/i,
  );
  return match ? parseCarat(match[1]) : null;
}

function detectMetalColor(title: string, options: ProductInput['options']) {
  const t = title.toLowerCase();
  if (/tri[- ]?colou?r/.test(t)) return 'Tri-Color';
  if (/two[- ]?tone/.test(t)) return 'Two-Tone';
  const colors = new Set<string>();
  if (/\byellow\b/.test(t)) colors.add('Yellow');
  if (/\bwhite\b/.test(t)) colors.add('White');
  if (/\brose\b/.test(t)) colors.add('Rose');
  if (colors.size > 1) return 'Two-Tone';
  if (colors.size === 1) return [...colors][0];

  const option = options?.find((o) => o.name.toLowerCase() === 'color');
  const value = option?.values.length === 1 ? option.values[0].toLowerCase() : '';
  if (value.includes('tri-color')) return 'Tri-Color';
  if (value.includes('two-tone') || value.includes('&')) return 'Two-Tone';
  if (value.startsWith('yellow')) return 'Yellow';
  if (value.startsWith('white')) return 'White';
  if (value.startsWith('rose')) return 'Rose';
  if (value.includes('sterling')) return 'Silver';
  return null;
}

export function classifyAttributes(product: ProductInput): ProductAttributes {
  const title = product.title;
  const t = title.toLowerCase();
  const vendor = product.vendor.trim().toLowerCase();
  const category = slugify(product.productType || 'other');
  const description = (product.description ?? '').toLowerCase();

  const isRcj = RCJ_VENDORS.includes(vendor);
  const isToo = TOO_VENDORS.includes(vendor);
  const sterling = /\bsterling\b|\b925\b/.test(t);
  const plated = /\bplated\b|\bvermeil\b/.test(t);
  // Rhodium and ruthenium plating are ordinary silver finishes, not gold.
  const goldPlated = /\bgold[- ]plated?\b|\bvermeil\b/.test(t);
  const karatMatch = t.match(/\b(10|14|18)\s?k(?:t|arat)?\b/);

  let line: ProductLine | null = null;
  let metal: MetalType | null = null;
  let goldPurity: ProductAttributes['goldPurity'] = null;
  let reviewReason: string | null = null;

  if (isToo) {
    line = 'too';
    metal = 'Gold-Layered';
  } else if (isRcj) {
    if (sterling) {
      line = 'silver';
      metal = goldPlated ? 'Gold-Plated Sterling Silver' : 'Sterling Silver';
    } else if (plated) {
      reviewReason = 'Plated, but the base metal is not named';
    } else if (karatMatch) {
      line = 'fine';
      metal = 'Solid Gold';
      goldPurity = `${karatMatch[1]}K` as ProductAttributes['goldPurity'];
    } else if (/\bgold\b/.test(t)) {
      // RCJ sometimes leaves the karat out of the title but states it in
      // the description ("crafted in 10k white gold"). Trust it only if the
      // description names one karat and no plated or silver base.
      const karats = new Set(
        [...description.matchAll(/\b(10|14|18)\s?k(?:t|arat)?\b/g)].map((m) => m[1]),
      );
      const notSolid = /\b(plated|filled|layered|vermeil|sterling|925)\b/.test(description);
      if (karats.size === 1 && !notSolid) {
        line = 'fine';
        metal = 'Solid Gold';
        goldPurity = `${[...karats][0]}K` as ProductAttributes['goldPurity'];
      } else {
        reviewReason =
          karats.size > 1
            ? 'No karat in the title, and the description names more than one'
            : 'Says gold, but no karat (10k/14k/18k) in the title or description';
      }
    } else {
      reviewReason = 'Metal not named in the title';
    }
  } else {
    reviewReason = `Unknown vendor "${product.vendor}"`;
  }

  // Diamonds. "Diamond Cut" / "Diamond-Cut" is a metal finish, not a stone.
  // "Diamond Cut" is a metal finish; "Diamond Motif / Pattern / Shape"
  // describes an outline. Neither is a stone. When the title only uses an
  // outline phrase, the description decides.
  const realDiamond = /\bdiamonds?\b(?![- ]?(cut|motifs?|patterns?|shapes?|shaped)\b)/;
  const outlineOnly = /\bdiamonds?[- ](motifs?|patterns?|shapes?|shaped)\b/.test(t);
  const mentionsDiamond =
    realDiamond.test(t) || (outlineOnly && realDiamond.test(description));
  const labDiamond = /\blab[- ]?(grown|created)\b/.test(t) && /\bdiamonds?\b/.test(t);
  // Gold-layered pieces use simulated stones; never call them diamonds.
  const diamondOrigin: ProductAttributes['diamondOrigin'] =
    line === 'too' || (!mentionsDiamond && !labDiamond)
      ? null
      : labDiamond
        ? 'Lab-Grown'
        : 'Natural';

  let diamondShape: string | null = null;
  if (diamondOrigin) {
    const shape = SHAPES.find((s) =>
      new RegExp(`\\b${s}(?:[- ](?:cut|shape|shaped)| (?:lab|diamond|halo|solitaire))`).test(t),
    );
    diamondShape = shape ? titleCase(shape) : null;
  }
  const carat = diamondOrigin
    ? (findCarat(title) ?? findCarat(product.description ?? ''))
    : null;

  // Real gemstones only on RCJ lines; gold-layered names like
  // "Emerald Avenue Set" are color names.
  const gemstones =
    line === 'too'
      ? []
      : GEMSTONES.filter(([pattern]) => pattern.test(t))
          .map(([, name]) => name)
          .filter(
            (name, index, all) =>
              !(name === 'Sapphire' && all.includes('Black Sapphire')) &&
              all.indexOf(name) === index,
          );

  const pearl = /\bpearls?\b/.test(t);
  const weddingBand = /\bwedding (band|ring)s?\b/.test(t);

  return {
    line,
    reviewReason,
    metal,
    goldPurity,
    metalColor: line ? detectMetalColor(title, product.options) : null,
    category,
    diamondOrigin,
    diamondShape,
    caratWeight: carat !== null && carat > 0 ? caratBucket(carat) : null,
    gemstones,
    pearl,
    birthstone: /\bbirthstones?\b/.test(t),
    moissanite: /\bmoissanite\b/.test(t),
    cubicZirconia: /\bcubic zirconias?\b|\bcz\b/.test(t),
    mens: /\bmen'?s\b/.test(t),
    // RCJ titles its lab-grown engagement rings "Diamond Solitaire Ring",
    // so a diamond solitaire ring counts as an engagement ring.
    engagement:
      /\bengagement\b/.test(t) ||
      (/\bsolitaire\b/.test(t) && category === 'rings' && diamondOrigin !== null),
    weddingBand,
    eternity: /\beternity\b/.test(t),
    anniversary: /\banniversary\b/.test(t),
    bridalSet: /\b(bridal|wedding|engagement) (ring )?sets?\b/.test(t),
    tennis: /\btennis\b/.test(t),
    stud: /\bstuds?\b/.test(t) && category === 'earrings',
    hoopHuggie: /\bhoops?\b|\bhuggies?\b/.test(t) && category === 'earrings',
    cuff: /\bcuffs?\b/.test(t),
    chain: category === 'chains' || (category === 'necklaces' && /\bchain\b/.test(t)),
    pendant:
      category === 'pendants' ||
      (/\bpendant\b/.test(t) && category !== 'chains'),
  };
}

export function metafieldsFor(a: ProductAttributes): MetafieldValues {
  const values: MetafieldValues = {};
  if (a.metal) values.metal_type = a.metal;
  if (a.goldPurity) values.gold_purity = a.goldPurity;
  if (a.metalColor) values.metal_color = a.metalColor;
  if (a.diamondOrigin) values.diamond_origin = a.diamondOrigin;
  if (a.diamondShape) values.diamond_shape = a.diamondShape;
  if (a.caratWeight) values.carat_weight = a.caratWeight;
  if (a.gemstones.length) values.gemstone_type = a.gemstones;
  return values;
}

/** Descriptive tags (the collection tags come from collections.ts). */
export function attributeTags(a: ProductAttributes): string[] {
  const tags: string[] = [];
  const add = (tag: string) => tags.push(`${TAG_PREFIX}${tag}`);
  if (a.line) add(`line-${a.line}`);
  else add('needs-review');
  if (a.metal) add(`metal-${slugify(a.metal)}`);
  if (a.diamondOrigin) {
    add('diamond');
    add(a.diamondOrigin === 'Lab-Grown' ? 'diamond-lab' : 'diamond-natural');
  }
  if (a.gemstones.length) add('gemstone');
  if (a.pearl) add('pearl');
  if (a.birthstone) add('birthstone');
  if (a.moissanite) add('moissanite');
  if (a.cubicZirconia) add('cz');
  if (a.mens) add('mens');
  return tags;
}
