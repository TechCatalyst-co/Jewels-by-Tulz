/**
 * Shopify products/create and products/update webhooks: sorts each new or
 * changed product into its collections and filters by running the catalog
 * classifier (the same one the backfill uses). Registered by
 * `scripts/catalog/setup.ts webhooks --url https://<site>/webhooks/products`.
 */
import type {Route} from './+types/webhooks.products';
import {
  type CatalogEnv,
  createCatalogAdmin,
  verifyShopifyHmac,
} from '~/lib/catalog/admin.server';
import {type AdminProduct, diff, isEmpty, PRODUCT_SELECTION, write} from '~/lib/catalog/sync';

const TOPICS = new Set(['products/create', 'products/update']);

export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') return new Response(null, {status: 405});

  const env = context.env as unknown as CatalogEnv;
  const secret = env.SHOPIFY_CATALOG_CLIENT_SECRET;
  if (!secret) {
    console.error('Products webhook: SHOPIFY_CATALOG_CLIENT_SECRET is not set');
    return new Response(null, {status: 500});
  }

  const rawBody = await request.text();
  const valid = await verifyShopifyHmac(
    rawBody,
    request.headers.get('X-Shopify-Hmac-Sha256'),
    secret,
  );
  if (!valid) return new Response(null, {status: 401});

  const topic = request.headers.get('X-Shopify-Topic') ?? '';
  if (!TOPICS.has(topic)) return new Response(null, {status: 200});

  let productId: string | undefined;
  try {
    productId = (JSON.parse(rawBody) as {admin_graphql_api_id?: string})
      .admin_graphql_api_id;
  } catch {
    return new Response(null, {status: 400});
  }
  if (!productId) return new Response(null, {status: 400});

  try {
    const admin = createCatalogAdmin(env);
    // Read the product fresh: the payload has no metafields, and a newer
    // update may already have landed.
    const data = await admin<{product: AdminProduct | null}>(
      `query($id: ID!) { product(id: $id) { ${PRODUCT_SELECTION} } }`,
      {id: productId},
    );
    if (!data.product) return new Response(null, {status: 200});

    const change = diff(data.product);
    // Our own write fires another products/update; it finds nothing to change.
    if (!isEmpty(change)) await write([change], admin);
    return new Response(null, {status: 200});
  } catch (error) {
    console.error('Products webhook failed:', error);
    // 500 so Shopify retries later.
    return new Response(null, {status: 500});
  }
}

export async function loader() {
  return new Response(null, {status: 405});
}
