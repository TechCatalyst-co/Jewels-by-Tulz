import {describe, expect, it} from 'vitest';
import {lineFromTags, productLabels} from './labels';
import {sizingLabelFor, sizingTypeFor} from './sizing';

const v = (value: string) => ({value});

describe('productLabels', () => {
  it('names solid gold with its purity and the diamond origin', () => {
    expect(
      productLabels({metalType: v('Solid Gold'), goldPurity: v('14K'), diamondOrigin: v('Lab-Grown')}),
    ).toEqual(['14K Solid Gold', 'Lab-Grown Diamond']);
    expect(productLabels({metalType: v('Solid Gold'), diamondOrigin: v('Natural')})).toEqual([
      'Solid Gold',
      'Natural Diamond',
    ]);
  });

  it('passes silver and gold-layered metals through', () => {
    expect(productLabels({metalType: v('Gold-Plated Sterling Silver')})).toEqual([
      'Gold-Plated Sterling Silver',
    ]);
    expect(productLabels({metalType: v('Gold-Layered')})).toEqual(['Gold-Layered']);
  });

  it('is empty when the fields are missing', () => {
    expect(productLabels({})).toEqual([]);
    expect(productLabels({metalType: null, diamondOrigin: {value: null}})).toEqual([]);
  });
});

describe('lineFromTags', () => {
  it('reads the jbt line tag', () => {
    expect(lineFromTags(['jbt:c-gold-rings', 'jbt:line-fine'])).toBe('fine');
    expect(lineFromTags(['jbt:line-too'])).toBe('too');
    expect(lineFromTags(['jbt:line-silver'])).toBe('silver');
    expect(lineFromTags(['sale'])).toBeNull();
    expect(lineFromTags(undefined)).toBeNull();
  });
});

describe('sizing labels', () => {
  it('names the size option by product type or collection title', () => {
    expect(sizingLabelFor(sizingTypeFor('Rings'), 'Size')).toBe('Ring Size');
    expect(sizingLabelFor(sizingTypeFor('Diamond Eternity Bands'), 'Size')).toBe('Ring Size');
    expect(sizingLabelFor(sizingTypeFor('Gold Chains'), 'Size')).toBe('Chain Length');
    expect(sizingLabelFor(sizingTypeFor('Diamond Tennis Bracelets'), 'Size')).toBe('Bracelet Length');
    expect(sizingLabelFor(sizingTypeFor('Anklets'), 'Size')).toBe('Anklet Length');
    expect(sizingLabelFor(sizingTypeFor('Necklaces'), 'Size')).toBe('Necklace Length');
  });

  it('does not read Earrings as rings, and falls back on mixed or unknown pages', () => {
    expect(sizingTypeFor('Diamond Earrings')).toBeUndefined();
    expect(sizingTypeFor('Rings & Bracelets')).toBeUndefined();
    expect(sizingLabelFor(undefined, 'Size')).toBe('Size');
  });
});
