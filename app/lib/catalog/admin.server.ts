/**
 * Admin GraphQL client for the products webhook, using the catalog-sync
 * app's client-credentials grant. (The scripts have their own client in
 * scripts/catalog/admin.ts that reads process.env and paces bulk work.)
 */
import type {AdminFn} from './sync.ts';

const API_VERSION = '2025-07';

export type CatalogEnv = {
  SHOPIFY_MYSHOPIFY_DOMAIN?: string;
  SHOPIFY_CATALOG_CLIENT_ID?: string;
  SHOPIFY_CATALOG_CLIENT_SECRET?: string;
};

let cached: {shop: string; value: string; expires: number} | null = null;

async function accessToken(shop: string, clientId: string, clientSecret: string) {
  if (cached && cached.shop === shop && Date.now() < cached.expires) return cached.value;
  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!response.ok) throw new Error(`Token exchange failed: HTTP ${response.status}`);
  const json = (await response.json()) as {access_token?: string; expires_in?: number};
  if (!json.access_token) throw new Error('Token response had no access token');
  cached = {
    shop,
    value: json.access_token,
    expires: Date.now() + ((json.expires_in ?? 3600) - 300) * 1000,
  };
  return cached.value;
}

export function createCatalogAdmin(env: CatalogEnv): AdminFn {
  const {SHOPIFY_MYSHOPIFY_DOMAIN: shop, SHOPIFY_CATALOG_CLIENT_ID: id, SHOPIFY_CATALOG_CLIENT_SECRET: secret} = env;
  if (!shop || !id || !secret) {
    throw new Error('Catalog sync is not configured (SHOPIFY_CATALOG_* variables)');
  }
  return async <T,>(query: string, variables: Record<string, unknown> = {}) => {
    const response = await fetch(`https://${shop}/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': await accessToken(shop, id, secret),
      },
      body: JSON.stringify({query, variables}),
    });
    if (!response.ok) throw new Error(`Admin API HTTP ${response.status}`);
    const json = (await response.json()) as {data?: T; errors?: {message: string}[]};
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '));
    return json.data as T;
  };
}

/** Checks Shopify's X-Shopify-Hmac-Sha256 header against the raw body. */
export async function verifyShopifyHmac(rawBody: string, header: string | null, secret: string) {
  if (!header) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign'],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody)),
  );
  let expected: Uint8Array;
  try {
    expected = Uint8Array.from(atob(header), (c) => c.charCodeAt(0));
  } catch {
    return false;
  }
  if (expected.length !== signature.length) return false;
  // Constant-time comparison.
  let difference = 0;
  for (let i = 0; i < signature.length; i++) difference |= signature[i] ^ expected[i];
  return difference === 0;
}
