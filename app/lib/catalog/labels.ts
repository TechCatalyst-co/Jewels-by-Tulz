/**
 * Plain-text labels shoppers see on product pages and cards, built from the
 * custom.* metafields the classifier writes. Text, not color, carries the
 * meaning, so the labels work for screen readers and in any contrast mode.
 */

type FieldValue = {value?: string | null} | null | undefined;

export type ProductLabelFields = {
  metalType?: FieldValue;
  goldPurity?: FieldValue;
  diamondOrigin?: FieldValue;
};

/** e.g. ["14K Solid Gold", "Lab-Grown Diamond"]. Empty when nothing is known. */
export function productLabels(fields: ProductLabelFields): string[] {
  const labels: string[] = [];
  const metal = fields.metalType?.value?.trim();
  const purity = fields.goldPurity?.value?.trim();
  if (metal === 'Solid Gold') {
    labels.push(purity ? `${purity} Solid Gold` : 'Solid Gold');
  } else if (metal) {
    labels.push(metal);
  }
  const origin = fields.diamondOrigin?.value?.trim();
  if (origin === 'Natural') labels.push('Natural Diamond');
  else if (origin === 'Lab-Grown') labels.push('Lab-Grown Diamond');
  return labels;
}

export type CatalogLine = 'fine' | 'silver' | 'too';

/** The product's line from its jbt:line-* tag, or null if it has none. */
export function lineFromTags(tags: readonly string[] | null | undefined): CatalogLine | null {
  for (const tag of tags ?? []) {
    if (tag === 'jbt:line-fine') return 'fine';
    if (tag === 'jbt:line-silver') return 'silver';
    if (tag === 'jbt:line-too') return 'too';
  }
  return null;
}
