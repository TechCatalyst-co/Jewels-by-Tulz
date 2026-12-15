/**
 * Minimal Shopify Admin GraphQL client for the catalog scripts.
 *
 * Uses the catalog-sync app's credentials (SHOPIFY_CATALOG_CLIENT_ID /
 * SHOPIFY_CATALOG_CLIENT_SECRET), exchanged for a short-lived token with
 * the client-credentials grant. Never the Newsletter app's keys.
 */
const API_VERSION = '2025-07';

const shop = process.env.SHOPIFY_MYSHOPIFY_DOMAIN;
const clientId = process.env.SHOPIFY_CATALOG_CLIENT_ID;
const clientSecret = process.env.SHOPIFY_CATALOG_CLIENT_SECRET;

let token: string | null = null;
let tokenExpires = 0;

async function accessToken() {
  if (token && Date.now() < tokenExpires) return token;
  if (!shop || !clientId || !clientSecret) {
    throw new Error(
      'Set SHOPIFY_MYSHOPIFY_DOMAIN, SHOPIFY_CATALOG_CLIENT_ID and SHOPIFY_CATALOG_CLIENT_SECRET in .env',
    );
  }
  const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!response.ok) throw new Error(`Token exchange failed: HTTP ${response.status}`);
  const json = (await response.json()) as {access_token: string; expires_in?: number};
  token = json.access_token;
  // Refresh a few minutes early; default to one hour if not stated.
  tokenExpires = Date.now() + ((json.expires_in ?? 3600) - 300) * 1000;
  return token;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type GraphQLResponse<T> = {
  data?: T;
  errors?: {message: string; extensions?: {code?: string}}[];
  extensions?: {
    cost?: {
      requestedQueryCost: number;
      throttleStatus: {currentlyAvailable: number; restoreRate: number};
    };
  };
};

/** Runs a query, waiting out throttling and retrying network errors. */
export async function admin<T = any>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    let json: GraphQLResponse<T>;
    try {
      const response = await fetch(
        `https://${shop}/admin/api/${API_VERSION}/graphql.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': await accessToken(),
          },
          body: JSON.stringify({query, variables}),
        },
      );
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status}`);
      }
      json = (await response.json()) as GraphQLResponse<T>;
    } catch (error) {
      if (attempt >= 6) throw error;
      await sleep(1000 * 2 ** attempt);
      continue;
    }

    const throttled = json.errors?.some((e) => e.extensions?.code === 'THROTTLED');
    if (throttled && attempt < 10) {
      await sleep(2000 * attempt);
      continue;
    }
    if (json.errors?.length) {
      throw new Error(json.errors.map((e) => e.message).join('; '));
    }

    // Stay under the cost bucket: pause if the next call might not fit.
    const cost = json.extensions?.cost;
    if (cost) {
      const {currentlyAvailable, restoreRate} = cost.throttleStatus;
      const needed = cost.requestedQueryCost * 1.5;
      if (currentlyAvailable < needed) {
        await sleep(((needed - currentlyAvailable) / restoreRate) * 1000);
      }
    }
    return json.data as T;
  }
}

/** Fails loudly on a mutation's userErrors. */
export function checkUserErrors(label: string, result: {userErrors?: {field?: string[] | null; message: string}[]}) {
  if (result?.userErrors?.length) {
    throw new Error(
      `${label}: ${result.userErrors.map((e) => `${e.field?.join('.') ?? ''} ${e.message}`).join('; ')}`,
    );
  }
}
