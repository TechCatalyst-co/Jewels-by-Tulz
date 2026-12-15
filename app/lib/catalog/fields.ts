/** Product metafields the classifier fills; used as storefront filters. */
export const FILTER_FIELDS = [
  {key: 'metal_type', name: 'Metal Type', list: false},
  {key: 'gold_purity', name: 'Gold Purity', list: false},
  {key: 'metal_color', name: 'Metal Color', list: false},
  {key: 'diamond_origin', name: 'Diamond Origin', list: false},
  {key: 'diamond_shape', name: 'Diamond Shape', list: false},
  {key: 'carat_weight', name: 'Carat Weight', list: false},
  {key: 'gemstone_type', name: 'Gemstone Type', list: true},
] as const;

export const FILTER_NAMESPACE = 'custom';
