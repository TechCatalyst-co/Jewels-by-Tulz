/**
 * Compares a product with what the classifier says it should carry, and
 * writes the difference: jbt: tags (no other tags are touched) and the
 * custom.* filter metafields. Shared by the backfill script and the
 * products webhook. A product that already matches is not written, which
 * also stops the webhook from looping on its own updates.
 */
import {TAG_PREFIX} from './classify.ts';
import {classifyProduct} from './collections.ts';
import {FILTER_FIELDS, FILTER_NAMESPACE} from './fields.ts';

export type AdminFn = <T = any>(
  query: string,
  variables?: Record<string, unknown>,
) => Promise<T>;

export type AdminProduct = {
  id: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  tags: string[];
  options: {name: string; values: string[]}[];
  metafields: {nodes: {key: string; value: string}[]};
};

export type Change = {
  product: AdminProduct;
  addTags: string[];
  removeTags: string[];
  set: {key: string; value: string; type: string}[];
  remove: string[];
};

/** The product fields diff() needs, for use inside a products/product query. */
export const PRODUCT_SELECTION = `
  id title vendor productType description tags
  options { name values }
  metafields(first: 30, namespace: "${FILTER_NAMESPACE}") { nodes { key value } }
`;

export function diff(product: AdminProduct): Change {
  const result = classifyProduct(product);
  const ownTags = product.tags.filter((t) => t.startsWith(TAG_PREFIX));
  const current = new Map(product.metafields.nodes.map((m) => [m.key, m.value]));
  const desired = result.metafields as Record<string, string | string[] | undefined>;

  const set: Change['set'] = [];
  const remove: string[] = [];
  for (const field of FILTER_FIELDS) {
    const value = desired[field.key];
    if (value === undefined) {
      if (current.has(field.key)) remove.push(field.key);
      continue;
    }
    const serialized = field.list ? JSON.stringify(value) : String(value);
    if (current.get(field.key) !== serialized) {
      set.push({
        key: field.key,
        value: serialized,
        type: field.list ? 'list.single_line_text_field' : 'single_line_text_field',
      });
    }
  }
  return {
    product,
    addTags: result.tags.filter((t) => !product.tags.includes(t)),
    removeTags: ownTags.filter((t) => !result.tags.includes(t)),
    set,
    remove,
  };
}

export const isEmpty = (c: Change) =>
  !c.addTags.length && !c.removeTags.length && !c.set.length && !c.remove.length;

type UserErrors = {userErrors?: {field?: string[] | null; message: string}[]};

/** Writes several products' changes in one aliased mutation. */
export async function write(changes: Change[], admin: AdminFn) {
  const parts: string[] = [];
  const declarations: string[] = [];
  const variables: Record<string, unknown> = {};
  const declare = (name: string, type: string, value: unknown) => {
    declarations.push(`$${name}: ${type}`);
    variables[name] = value;
  };

  changes.forEach((c, i) => {
    if (!c.addTags.length && !c.removeTags.length) return;
    declare(`id${i}`, 'ID!', c.product.id);
    if (c.addTags.length) {
      declare(`add${i}`, '[String!]!', c.addTags);
      parts.push(`a${i}: tagsAdd(id: $id${i}, tags: $add${i}) { userErrors { field message } }`);
    }
    if (c.removeTags.length) {
      declare(`rem${i}`, '[String!]!', c.removeTags);
      parts.push(`r${i}: tagsRemove(id: $id${i}, tags: $rem${i}) { userErrors { field message } }`);
    }
  });

  // metafieldsSet takes at most 25 metafields per call.
  const sets = changes.flatMap((c) =>
    c.set.map((m) => ({ownerId: c.product.id, namespace: FILTER_NAMESPACE, ...m})),
  );
  for (let i = 0; i * 25 < sets.length; i++) {
    declare(`set${i}`, '[MetafieldsSetInput!]!', sets.slice(i * 25, i * 25 + 25));
    parts.push(`s${i}: metafieldsSet(metafields: $set${i}) { userErrors { field message } }`);
  }

  const deletes = changes.flatMap((c) =>
    c.remove.map((key) => ({ownerId: c.product.id, namespace: FILTER_NAMESPACE, key})),
  );
  if (deletes.length) {
    declare('del', '[MetafieldIdentifierInput!]!', deletes);
    parts.push('d: metafieldsDelete(metafields: $del) { userErrors { field message } }');
  }
  if (!parts.length) return;

  const data = await admin<Record<string, UserErrors>>(
    `mutation(${declarations.join(', ')}) { ${parts.join(' ')} }`,
    variables,
  );
  const problems = Object.entries(data ?? {}).flatMap(([alias, value]) =>
    (value?.userErrors ?? []).map(
      (e) => `${alias}: ${e.field?.join('.') ?? ''} ${e.message}`,
    ),
  );
  if (problems.length) throw new Error(problems.join('; '));
}
