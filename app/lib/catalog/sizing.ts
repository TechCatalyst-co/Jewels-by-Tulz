/**
 * What the "Size" variant option means for a kind of jewelry, so the filter
 * can say Ring Size or Chain Length instead of a bare "Size".
 */
export type SizingType = 'ring' | 'chain' | 'necklace' | 'bracelet' | 'anklet';

const SIZING: {type: SizingType; pattern: RegExp; label: string}[] = [
  // \b keeps "Earrings" from matching "rings".
  {type: 'ring', pattern: /\b(rings?|bands?)\b/i, label: 'Ring Size'},
  {type: 'chain', pattern: /\bchains?\b/i, label: 'Chain Length'},
  {type: 'necklace', pattern: /\bnecklaces?\b/i, label: 'Necklace Length'},
  {type: 'bracelet', pattern: /\bbracelets?\b/i, label: 'Bracelet Length'},
  {type: 'anklet', pattern: /\banklets?\b/i, label: 'Anklet Length'},
];

/**
 * The sizing type a product type or collection title names. Undefined when
 * it names none, or more than one (a "Rings & Bracelets" page).
 */
export function sizingTypeFor(text: string | undefined): SizingType | undefined {
  if (!text) return undefined;
  const matches = SIZING.filter((entry) => entry.pattern.test(text));
  return matches.length === 1 ? matches[0].type : undefined;
}

/** "Ring Size", "Chain Length"… or the option's own name when unknown. */
export function sizingLabelFor(type: SizingType | undefined, optionName: string) {
  return SIZING.find((entry) => entry.type === type)?.label ?? optionName;
}
