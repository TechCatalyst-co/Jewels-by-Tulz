import {describe, expect, it} from 'vitest';
import {categoryGroupsFor} from './menu.ts';

describe('categoryGroupsFor', () => {
  it('gives Fine Jewelry its four groups, without Featured', () => {
    const groups = categoryGroupsFor('fine-jewelry');
    expect(groups.map((g) => g.heading)).toEqual([
      'Diamond Jewelry',
      'Solid Gold Jewelry',
      'Gemstone Jewelry',
      "Men's Jewelry",
    ]);
    expect(groups[0].to).toBe('/collections/diamond-jewelry');
    expect(groups[0].links[0]).toMatchObject({
      label: 'Diamond Rings',
      collection: 'diamond-rings',
    });
  });

  it('gives single-group lines one unheaded group', () => {
    const silver = categoryGroupsFor('sterling-silver');
    expect(silver).toHaveLength(1);
    expect(silver[0].heading).toBeUndefined();
    expect(silver[0].links.map((l) => l.label)).toContain('Earrings');
  });

  it('drops the Shop All link that points back at Jewels by Tulz Too', () => {
    const [group] = categoryGroupsFor('gold-layered-plus');
    expect(group.links.map((l) => l.collection)).not.toContain('gold-layered-plus');
    expect(group.links[0].label).toBe('Rings');
  });

  it('gives a group page its own column', () => {
    const [group] = categoryGroupsFor('diamond-jewelry');
    expect(group.heading).toBeUndefined();
    expect(group.links.map((l) => l.collection)).toContain('diamond-studs');
  });

  it('gives other collections nothing', () => {
    expect(categoryGroupsFor('rings')).toEqual([]);
    expect(categoryGroupsFor('best-sellers')).toEqual([]);
  });
});
