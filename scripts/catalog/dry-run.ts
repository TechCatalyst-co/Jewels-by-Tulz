/**
 * Classify every product and report the result. Read-only: it uses the
 * public Storefront API and writes nothing to Shopify.
 *
 *   node --env-file=.env scripts/catalog/dry-run.ts [--csv out.csv]
 */
import {writeFileSync} from 'node:fs';
import {classifyProduct, CATALOG_COLLECTIONS} from '../../app/lib/catalog/collections.ts';

type Product = {
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  options: {name: string; values: string[]}[];
};

const domain = process.env.PUBLIC_STORE_DOMAIN;
const token = process.env.PUBLIC_STOREFRONT_API_TOKEN;
if (!domain || !token) throw new Error('PUBLIC_STORE_DOMAIN / PUBLIC_STOREFRONT_API_TOKEN missing');

async function fetchProducts(): Promise<Product[]> {
  const products: Product[] = [];
  let after: string | null = null;
  do {
    const response = await fetch(`https://${domain}/api/2025-07/graphql.json`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': token!},
      body: JSON.stringify({
        query: `query($after: String) { products(first: 250, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes { handle title vendor productType description options { name values } } } }`,
        variables: {after},
      }),
    });
    const json = (await response.json()) as any;
    const page = json.data.products;
    products.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return products;
}

const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
const print = (heading: string, map: Map<string, number>) => {
  console.log(`\n${heading}`);
  for (const [key, n] of [...map].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(5)}  ${key}`);
};

const products = await fetchProducts();
const lines = new Map<string, number>();
const collections = new Map<string, number>();
const filters: Record<string, Map<string, number>> = {};
const review: string[] = [];
const rows = [['handle', 'title', 'vendor', 'type', 'line', 'metal', 'collections'].join(',')];

for (const product of products) {
  const result = classifyProduct(product);
  const line = result.attributes.line ?? 'NEEDS REVIEW';
  count(lines, line);
  if (!result.attributes.line) review.push(`  ${product.title}  (${result.attributes.reviewReason})`);
  result.collections.forEach((handle) => count(collections, handle));
  for (const [key, value] of Object.entries(result.metafields)) {
    filters[key] ??= new Map();
    for (const v of [value].flat()) count(filters[key], String(v));
  }
  rows.push(
    [product.handle, product.title, product.vendor, product.productType, line, result.attributes.metal ?? '', result.collections.join(' ')]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(','),
  );
}

console.log(`Products: ${products.length}`);
print('Product lines', lines);
console.log('\nCollections (in menu order)');
for (const c of CATALOG_COLLECTIONS) {
  const n = collections.get(c.handle) ?? 0;
  console.log(`  ${String(n).padStart(5)}  ${c.title}${n === 0 ? '   <- empty, hidden from the menu' : ''}`);
}
for (const [key, map] of Object.entries(filters)) print(`Filter: ${key}`, map);
console.log(`\nNeeds review (${review.length}):\n${review.join('\n')}`);

const csvFlag = process.argv.indexOf('--csv');
if (csvFlag > -1) {
  writeFileSync(process.argv[csvFlag + 1], rows.join('\n'));
  console.log(`\nWrote ${process.argv[csvFlag + 1]}`);
}
