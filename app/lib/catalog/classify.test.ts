import {describe, expect, it} from 'vitest';
import {caratBucket, parseCarat} from './classify.ts';
import {classifyProduct} from './collections.ts';

const rcj = (title: string, productType: string, color?: string) =>
  classifyProduct({
    vendor: 'RCJ',
    productType,
    title,
    options: color ? [{name: 'color', values: [color]}] : [],
  });

describe('product lines', () => {
  it('puts karat gold from RCJ in Fine Jewelry', () => {
    const r = rcj('14K Yellow Gold Mirror Kite Link Drop Earrings', 'Earrings');
    expect(r.attributes.line).toBe('fine');
    expect(r.metafields).toMatchObject({
      metal_type: 'Solid Gold',
      gold_purity: '14K',
      metal_color: 'Yellow',
    });
    expect(r.collections).toEqual(
      expect.arrayContaining(['fine-jewelry', 'solid-gold-jewelry', 'gold-earrings']),
    );
  });

  it('treats rhodium and ruthenium plating as plain sterling, not gold-plated', () => {
    for (const title of [
      'Rhodium Plated Sterling Silver Snake Style Chain (1.20 mm)',
      'Sterling Silver Black Ruthenium Plated Oval Link Bracelet (5.60 mm)',
    ]) {
      const r = classifyProduct({vendor: 'RCJ', productType: 'Chains', title});
      expect(r.attributes.line).toBe('silver');
      expect(r.metafields.metal_type).toBe('Sterling Silver');
    }
    const gold = classifyProduct({
      vendor: 'RCJ',
      productType: 'Chains',
      title: 'Sterling Silver Yellow Gold Plated Round Link Paperclip Chain (4.10 mm)',
    });
    expect(gold.metafields.metal_type).toBe('Gold-Plated Sterling Silver');
  });

  it('puts gold-plated sterling in Sterling Silver, never Fine Jewelry', () => {
    const r = rcj(
      '14k Yellow Gold Plated Sterling Silver Polished Hoop Earrings',
      'Earrings',
    );
    expect(r.attributes.line).toBe('silver');
    expect(r.metafields.metal_type).toBe('Gold-Plated Sterling Silver');
    expect(r.metafields.gold_purity).toBeUndefined();
    expect(r.collections).toContain('sterling-silver-earrings');
    expect(r.collections).not.toContain('fine-jewelry');
  });

  it('treats sterling with 18k gold accents as sterling silver', () => {
    const r = rcj(
      '18k Yellow Gold & Sterling Silver Cushion Amethyst & Diamond Earrings (.05cttw)',
      'Earrings',
    );
    expect(r.attributes.line).toBe('silver');
    expect(r.metafields.metal_type).toBe('Sterling Silver');
    expect(r.collections).not.toContain('diamond-earrings');
  });

  it('keeps Branvas / My Store products in Jewels by Tulz Too only', () => {
    const r = classifyProduct({
      vendor: 'My Store',
      productType: 'Bracelets',
      title: 'Eternal Sparkle Tennis Moissanite Bracelet',
    });
    expect(r.attributes.line).toBe('too');
    expect(r.metafields.metal_type).toBe('Gold-Layered');
    expect(r.metafields.diamond_origin).toBeUndefined();
    expect(r.tags).toContain('jbt:moissanite');
    expect(r.collections).toEqual(['gold-layered-plus', 'gold-layered-plus-bracelets']);
  });

  it('does not read gold-layered color names as real gemstones', () => {
    const r = classifyProduct({
      vendor: 'My Store',
      productType: 'Earrings',
      title: 'Emerald Huggie Hoops',
    });
    expect(r.metafields.gemstone_type).toBeUndefined();
    expect(r.collections).toContain('gold-layered-plus-hoops-huggies');
  });

  it('flags RCJ gold with no karat anywhere for review instead of guessing', () => {
    const r = rcj('Diamond Cut Cable Link Chain in Rose Gold (0.87 mm)', 'Chains');
    expect(r.attributes.line).toBeNull();
    expect(r.tags).toContain('jbt:needs-review');
    expect(r.collections).toEqual([]);
  });

  it('reads the karat from the description when the title leaves it out', () => {
    const r = classifyProduct({
      vendor: 'RCJ',
      productType: 'Chains',
      title: 'Double Extendable Diamond Cut Cable Chain in White Gold (0.87 mm)',
      description:
        'Double extendable diamond cut cable chain crafted in 10k white gold measuring 0.87 millimeters in width.',
    });
    expect(r.attributes.line).toBe('fine');
    expect(r.metafields).toMatchObject({gold_purity: '10K', metal_type: 'Solid Gold'});
    expect(r.attributes.diamondOrigin).toBeNull();
    expect(r.collections).toContain('gold-chains');
  });

  it('does not trust a description that names plating or two karats', () => {
    const plated = classifyProduct({
      vendor: 'RCJ',
      productType: 'Chains',
      title: 'Rope Chain in Yellow Gold',
      description: '14k yellow gold plated over brass.',
    });
    expect(plated.attributes.line).toBeNull();
    const mixed = classifyProduct({
      vendor: 'RCJ',
      productType: 'Earrings',
      title: 'Hoop Earrings in Yellow Gold',
      description: 'Available in 10k or 14k yellow gold.',
    });
    expect(mixed.attributes.line).toBeNull();
  });
});

describe('diamonds', () => {
  it('does not count a "Diamond Cut" chain as a diamond', () => {
    const r = rcj('14k Yellow Gold Diamond Cut Rope Chain (2.50 mm)', 'Chains');
    expect(r.attributes.diamondOrigin).toBeNull();
    expect(r.collections).toContain('gold-chains');
    expect(r.collections).not.toContain('diamond-jewelry');
  });

  it('treats "Diamond Motif / Pattern / Shape" as an outline, not a stone', () => {
    for (const title of [
      '14k Yellow Gold Diamond Shape Chain Drop Earrings',
      '10k Yellow Gold Dual-Textured Diamond Pattern Bangle (12.00 mm)',
      '14K Yellow Gold Polished Diamond Motif Chain (3.00 mm)',
    ]) {
      const r = rcj(title, 'Earrings');
      expect(r.attributes.diamondOrigin).toBeNull();
      expect(r.collections).toContain('solid-gold-jewelry');
    }
  });

  it('lets the description confirm real diamonds and give the carat weight', () => {
    const r = classifyProduct({
      vendor: 'RCJ',
      productType: 'Rings',
      title: '14K Yellow Gold Textured Diamond Shape Fancy Ring',
      description: 'Set with round diamonds totaling 0.03 cttw.',
    });
    expect(r.attributes.diamondOrigin).toBe('Natural');
    expect(r.metafields.carat_weight).toBe('Under 1/4 ct');
    expect(r.collections).toContain('diamond-rings');
  });

  it('reads the "cctw" spelling', () => {
    const r = rcj(
      'Lab Grown Round Diamond Tennis Bracelet in 14k White Gold (10 cctw F/G  VS2/SI1)',
      'Bracelets',
    );
    expect(r.metafields.carat_weight).toBe('2 ct and over');
    expect(r.collections).toContain('diamond-tennis-bracelets');
  });

  it('separates lab-grown from natural diamonds', () => {
    const lab = rcj(
      'Emerald Cut Lab Grown Diamond Eternity Ring in 14k White Gold (6 cttw FG/VS2)',
      'Rings',
    );
    expect(lab.metafields).toMatchObject({
      diamond_origin: 'Lab-Grown',
      diamond_shape: 'Emerald',
      carat_weight: '2 ct and over',
      metal_color: 'White',
    });
    // An emerald-cut diamond is not an emerald.
    expect(lab.metafields.gemstone_type).toBeUndefined();
    expect(lab.collections).toEqual(
      expect.arrayContaining(['diamond-rings', 'diamond-eternity-bands', 'eternity-bands']),
    );

    const natural = rcj(
      'Solitaire Two Stone Diamond Ring in 14k White Gold (1/2 cttw)',
      'Rings',
    );
    expect(natural.metafields.diamond_origin).toBe('Natural');
    expect(natural.metafields.carat_weight).toBe('1/2 to 1 ct');
  });

  it('sorts engagement rings by diamond origin', () => {
    const natural = rcj(
      '14k White And Rose Gold Bypass Diamond Engagement Ring (1 1/4 cttw)',
      'Rings',
    );
    expect(natural.collections).toContain('natural-diamond-engagement-rings');
    expect(natural.collections).not.toContain('lab-grown-diamond-engagement-rings');
    expect(natural.metafields.metal_color).toBe('Two-Tone');

    const lab = rcj(
      'Round Lab Grown Diamond Engagement Ring in 14k Yellow Gold (1 cttw)',
      'Rings',
    );
    expect(lab.collections).toContain('lab-grown-diamond-engagement-rings');
    expect(lab.collections).not.toContain('natural-diamond-engagement-rings');
    expect(lab.metafields.diamond_shape).toBe('Round');
  });

  it('counts a diamond solitaire ring as an engagement ring', () => {
    const r = rcj(
      '1 Carat Cushion Lab Grown IGI G/VS1 Diamond Solitaire Ring in 10K White Gold',
      'Rings',
    );
    expect(r.collections).toContain('lab-grown-diamond-engagement-rings');
    expect(r.metafields).toMatchObject({
      diamond_origin: 'Lab-Grown',
      diamond_shape: 'Cushion',
      carat_weight: '1 to 2 ct',
      gold_purity: '10K',
    });
    expect(
      rcj('1.50Ct Cushion Lab Grown IGI G/VS1 Diamond Ring in 10K Yellow Gold', 'Rings')
        .metafields.carat_weight,
    ).toBe('1 to 2 ct');
  });

  it('finds studs and tennis pieces', () => {
    expect(
      rcj('Diamond Stud Earrings in 14k White Gold (1/4 cttw)', 'Earrings').collections,
    ).toContain('diamond-studs');
    expect(
      rcj('Diamond Tennis Bracelet in 14k Yellow Gold (2 cttw)', 'Bracelets').collections,
    ).toContain('diamond-tennis-bracelets');
  });
});

describe('gemstones and men', () => {
  it('lists gemstones and keeps them out of plain gold', () => {
    const r = rcj('14k Yellow Gold Black Onyx Cross Pendant', 'Pendants');
    expect(r.metafields.gemstone_type).toEqual(['Onyx']);
    expect(r.collections).toContain('gemstone-pendants');
    expect(r.collections).not.toContain('gold-pendants');
  });

  it("finds men's pieces with or without an apostrophe", () => {
    const r = rcj("Men's 14k Yellow Gold Curb Chain Bracelet", 'Bracelets');
    expect(r.collections).toContain('mens-bracelets');
    expect(rcj('14k Gold Womens Ring', 'Rings').attributes.mens).toBe(false);
  });
});

describe('carat parsing', () => {
  it('reads fractions, mixed numbers and decimals', () => {
    expect(parseCarat('1/2')).toBe(0.5);
    expect(parseCarat('1 1/8')).toBe(1.125);
    expect(parseCarat('.05')).toBe(0.05);
    expect(caratBucket(0.05)).toBe('Under 1/4 ct');
    expect(caratBucket(1)).toBe('1 to 2 ct');
  });
});
