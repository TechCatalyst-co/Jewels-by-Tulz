/**
 * Creates the store structure the catalog sorts into. Safe to re-run:
 * it creates what is missing and updates what exists.
 *
 *   node --env-file=.env scripts/catalog/setup.ts definitions [--dry-run]
 *   node --env-file=.env scripts/catalog/setup.ts collections [--dry-run]
 *   node --env-file=.env scripts/catalog/setup.ts redirects   [--dry-run]
 *   node --env-file=.env scripts/catalog/setup.ts webhooks --url https://<site>/webhooks/products [--dry-run]
 *
 * Run order: definitions, then backfill.ts, then collections, then
 * redirects. Collections switch to tag rules, so the tags must exist
 * first or the live collections would empty out.
 *
 * Run webhooks only after the site with /webhooks/products is deployed
 * and its host has the SHOPIFY_CATALOG_* variables.
 *
 * Never deletes or unpublishes anything.
 */
import {CATALOG_COLLECTIONS, collectionTag} from '../../app/lib/catalog/collections.ts';
import {admin, checkUserErrors} from './admin.ts';
import {FILTER_FIELDS} from '../../app/lib/catalog/fields.ts';

const step = process.argv[2];
const dryRun = process.argv.includes('--dry-run');
const log = (...parts: unknown[]) => console.log(dryRun ? '[dry run]' : '', ...parts);

/* ------------------------- Metafield definitions ------------------------- */


async function definitions() {
  const existing = await admin(`{
    metafieldDefinitions(first: 100, ownerType: PRODUCT, namespace: "custom") {
      nodes { key }
    }
  }`);
  const have = new Set(existing.metafieldDefinitions.nodes.map((n: {key: string}) => n.key));
  for (const field of FILTER_FIELDS) {
    if (have.has(field.key)) {
      log(`definition custom.${field.key}: already exists`);
      continue;
    }
    log(`definition custom.${field.key}: create`);
    if (dryRun) continue;
    const result = await admin(
      `mutation($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) {
          createdDefinition { id }
          userErrors { field message }
        }
      }`,
      {
        definition: {
          name: field.name,
          namespace: 'custom',
          key: field.key,
          type: field.list ? 'list.single_line_text_field' : 'single_line_text_field',
          ownerType: 'PRODUCT',
          description: 'Set automatically by the catalog classifier (jbt:). Used for storefront filters.',
          access: {storefront: 'PUBLIC_READ'},
        },
      },
    );
    checkUserErrors(`custom.${field.key}`, result.metafieldDefinitionCreate);
  }
}

/* ------------------------------ Collections ------------------------------ */

type ExistingCollection = {
  id: string;
  handle: string;
  title: string;
  ruleSet: {rules: {column: string; condition: string}[]} | null;
};

async function allCollections(): Promise<ExistingCollection[]> {
  const out: ExistingCollection[] = [];
  let after: string | null = null;
  do {
    const data: any = await admin(
      `query($after: String) {
        collections(first: 250, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes { id handle title ruleSet { rules { column condition } } }
        }
      }`,
      {after},
    );
    out.push(...data.collections.nodes);
    after = data.collections.pageInfo.hasNextPage ? data.collections.pageInfo.endCursor : null;
  } while (after);
  return out;
}

async function collections() {
  const existing = new Map((await allCollections()).map((c) => [c.handle, c]));
  // New collections go to the same channels as the existing line collections.
  const reference = await admin(`{
    collectionByIdentifier(identifier: {handle: "fine-jewelry"}) {
      resourcePublicationsV2(first: 20) { nodes { isPublished publication { id name } } }
    }
  }`);
  const publications: {id: string; name: string}[] =
    reference.collectionByIdentifier.resourcePublicationsV2.nodes
      .filter((n: any) => n.isPublished)
      .map((n: any) => n.publication);
  log(`publishing new collections to: ${publications.map((p) => p.name).join(', ')}`);

  const counts = {created: 0, updated: 0, unchanged: 0, skipped: 0};
  for (const definition of CATALOG_COLLECTIONS) {
    const tag = collectionTag(definition.handle);
    const ruleSet = {
      appliedDisjunctively: false,
      rules: [{column: 'TAG', relation: 'EQUALS', condition: tag}],
    };
    const current = existing.get(definition.handle);

    if (current && !current.ruleSet) {
      log(`SKIP ${definition.handle}: exists as a manual collection; left as is`);
      counts.skipped++;
      continue;
    }
    if (current) {
      const rules = current.ruleSet!.rules;
      if (rules.length === 1 && rules[0].column === 'TAG' && rules[0].condition === tag) {
        counts.unchanged++;
        continue;
      }
      log(`update ${definition.handle}: rule -> tag ${tag} (title "${current.title}" kept)`);
      counts.updated++;
      if (dryRun) continue;
      const result = await admin(
        `mutation($input: CollectionInput!) {
          collectionUpdate(input: $input) { collection { id } userErrors { field message } }
        }`,
        {input: {id: current.id, ruleSet}},
      );
      checkUserErrors(definition.handle, result.collectionUpdate);
      continue;
    }

    log(`create ${definition.handle} "${definition.title}"`);
    counts.created++;
    if (dryRun) continue;
    const created = await admin(
      `mutation($input: CollectionInput!) {
        collectionCreate(input: $input) { collection { id } userErrors { field message } }
      }`,
      {input: {title: definition.title, handle: definition.handle, ruleSet, sortOrder: 'BEST_SELLING'}},
    );
    checkUserErrors(definition.handle, created.collectionCreate);
    const published = await admin(
      `mutation($id: ID!, $input: [PublicationInput!]!) {
        publishablePublish(id: $id, input: $input) { userErrors { field message } }
      }`,
      {
        id: created.collectionCreate.collection.id,
        input: publications.map((p) => ({publicationId: p.id})),
      },
    );
    checkUserErrors(`${definition.handle} publish`, published.publishablePublish);
  }
  log('collections:', counts);
}

/* ------------------------------- Redirects ------------------------------- */

const typeFilter = (handle: string, productType: string) =>
  `/collections/${handle}?filter=${encodeURIComponent(JSON.stringify({productType}))}`;

/**
 * Old per-type collections replaced by the new structure. They only take
 * effect once the old collection is removed from the site, which is a
 * separate, approved step; until then the old page still answers.
 */
export const REDIRECTS: Record<string, string> = {
  '/collections/fine-jewelry-rings': typeFilter('fine-jewelry', 'Rings'),
  '/collections/fine-jewelry-earrings': typeFilter('fine-jewelry', 'Earrings'),
  '/collections/fine-jewelry-necklaces': typeFilter('fine-jewelry', 'Necklaces'),
  '/collections/fine-jewelry-chains': typeFilter('fine-jewelry', 'Chains'),
  '/collections/fine-jewelry-bracelets': typeFilter('fine-jewelry', 'Bracelets'),
  '/collections/fine-jewelry-bangles': typeFilter('fine-jewelry', 'Bangles'),
  '/collections/fine-jewelry-pendants': typeFilter('fine-jewelry', 'Pendants'),
  '/collections/fine-jewelry-charms': typeFilter('fine-jewelry', 'Charms'),
  '/collections/fine-jewelry-anklets': typeFilter('fine-jewelry', 'Anklets'),
  '/collections/fine-jewelry-toe-rings': typeFilter('fine-jewelry', 'Toe Rings'),
  '/collections/gold-layered-plus-bangles': '/collections/gold-layered-plus-bangles-cuffs',
  '/collections/gold-layered-plus-toe-rings': '/collections/gold-layered-plus',
};

async function redirects() {
  const data = await admin(`{ urlRedirects(first: 250) { nodes { id path target } } }`);
  const existing = new Map<string, {id: string; target: string}>(
    data.urlRedirects.nodes.map((r: any) => [r.path, r]),
  );
  for (const [path, target] of Object.entries(REDIRECTS)) {
    const current = existing.get(path);
    // Shopify stores targets partly decoded (%3A comes back as ':').
    if (current && decodeURIComponent(current.target) === decodeURIComponent(target)) {
      log(`redirect ${path}: already set`);
      continue;
    }
    log(`redirect ${path} -> ${target}${current ? ' (update)' : ''}`);
    if (dryRun) continue;
    const result = current
      ? await admin(
          `mutation($id: ID!, $r: UrlRedirectInput!) {
            urlRedirectUpdate(id: $id, urlRedirect: $r) { userErrors { field message } }
          }`,
          {id: current.id, r: {path, target}},
        )
      : await admin(
          `mutation($r: UrlRedirectInput!) {
            urlRedirectCreate(urlRedirect: $r) { userErrors { field message } }
          }`,
          {r: {path, target}},
        );
    const errors = (current ? result.urlRedirectUpdate : result.urlRedirectCreate).userErrors;
    if (errors.length) log(`  not saved: ${errors.map((e: any) => e.message).join('; ')}`);
  }
}

/* ------------------------------- Webhooks -------------------------------- */

const WEBHOOK_TOPICS = ['PRODUCTS_CREATE', 'PRODUCTS_UPDATE'];

async function webhooks() {
  const urlFlag = process.argv.indexOf('--url');
  const url = urlFlag > -1 ? process.argv[urlFlag + 1] : '';
  if (!/^https:\/\/[^/]+\/webhooks\/products$/.test(url ?? '')) {
    throw new Error('Pass --url https://<site>/webhooks/products');
  }
  const existing = await admin(`{
    webhookSubscriptions(first: 50) {
      nodes { id topic endpoint { __typename ... on WebhookHttpEndpoint { callbackUrl } } }
    }
  }`);
  for (const topic of WEBHOOK_TOPICS) {
    const current = existing.webhookSubscriptions.nodes.filter((w: any) => w.topic === topic);
    if (current.some((w: any) => w.endpoint?.callbackUrl === url)) {
      log(`webhook ${topic}: already set`);
      continue;
    }
    for (const other of current) {
      log(`webhook ${topic}: also sends to ${other.endpoint?.callbackUrl} (left as is)`);
    }
    log(`webhook ${topic} -> ${url}`);
    if (dryRun) continue;
    const result = await admin(
      `mutation($topic: WebhookSubscriptionTopic!, $sub: WebhookSubscriptionInput!) {
        webhookSubscriptionCreate(topic: $topic, webhookSubscription: $sub) {
          userErrors { field message }
        }
      }`,
      {topic, sub: {callbackUrl: url, format: 'JSON'}},
    );
    checkUserErrors(`webhook ${topic}`, result.webhookSubscriptionCreate);
  }
}

const steps: Record<string, () => Promise<void>> = {definitions, collections, redirects, webhooks};
if (!steps[step]) {
  console.error('Usage: setup.ts definitions|collections|redirects|webhooks [--dry-run]');
  process.exit(1);
}
await steps[step]();
