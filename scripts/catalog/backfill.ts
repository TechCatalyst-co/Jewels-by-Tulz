/**
 * Classifies every product in the store and writes the result:
 *  - jbt: tags (only jbt: tags are added or removed; others are left alone)
 *  - the custom.* filter metafields (set, or deleted when no longer true)
 *
 * Safe to re-run: products that already match are not touched.
 *
 *   node --env-file=.env scripts/catalog/backfill.ts [--dry-run] [--limit N]
 *
 * Run setup.ts definitions first so the metafields have their definitions.
 */
import {
  type AdminProduct,
  diff,
  isEmpty,
  PRODUCT_SELECTION,
  write,
} from '../../app/lib/catalog/sync.ts';
import {admin} from './admin.ts';

const dryRun = process.argv.includes('--dry-run');
const limitFlag = process.argv.indexOf('--limit');
const limit = limitFlag > -1 ? Number(process.argv[limitFlag + 1]) : Infinity;
const BATCH = 10;

async function* products(): AsyncGenerator<AdminProduct> {
  let after: string | null = null;
  let seen = 0;
  do {
    const data: any = await admin(
      `query($after: String) {
        products(first: 100, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes { ${PRODUCT_SELECTION} }
        }
      }`,
      {after},
    );
    for (const node of data.products.nodes) {
      if (seen++ >= limit) return;
      yield node;
    }
    after = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (after);
}

const totals = {seen: 0, changed: 0, tagsAdded: 0, tagsRemoved: 0, fieldsSet: 0, fieldsRemoved: 0};
let pending: ReturnType<typeof diff>[] = [];
const started = Date.now();

for await (const product of products()) {
  totals.seen++;
  const change = diff(product);
  if (isEmpty(change)) continue;
  totals.changed++;
  totals.tagsAdded += change.addTags.length;
  totals.tagsRemoved += change.removeTags.length;
  totals.fieldsSet += change.set.length;
  totals.fieldsRemoved += change.remove.length;
  if (dryRun) continue;
  pending.push(change);
  if (pending.length === BATCH) {
    await write(pending, admin);
    pending = [];
  }
  if (totals.changed % 200 === 0) {
    console.log(`  ${totals.seen} read, ${totals.changed} updated, ${Math.round((Date.now() - started) / 1000)}s`);
  }
}
if (pending.length) await write(pending, admin);

console.log(dryRun ? 'Dry run (nothing written):' : 'Done:', totals);
