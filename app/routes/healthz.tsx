/**
 * Healthcheck for uptime monitors: 200 when the app is up and the Shopify
 * Storefront API answers, 503 when Shopify fails or is too slow. Failure
 * details go to the server log only, since this URL is public.
 */
import type {Route} from './+types/healthz';

const SHOPIFY_TIMEOUT_MS = 5000;

export async function loader({context}: Route.LoaderArgs) {
  const healthy = await isShopifyReachable(context.storefront);

  return Response.json(
    {status: healthy ? 'ok' : 'error', shopify: healthy ? 'ok' : 'error'},
    {
      status: healthy ? 200 : 503,
      headers: {
        // A cached answer would hide an outage.
        'Cache-Control': 'no-store',
        'Netlify-CDN-Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    },
  );
}

async function isShopifyReachable(
  storefront: Route.LoaderArgs['context']['storefront'],
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const {shop, errors} = await Promise.race([
      storefront.query(HEALTHCHECK_QUERY, {cache: storefront.CacheNone()}),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`No answer in ${SHOPIFY_TIMEOUT_MS}ms`)),
          SHOPIFY_TIMEOUT_MS,
        );
      }),
    ]);
    if (errors?.length) throw errors[0];
    return Boolean(shop?.id);
  } catch (error) {
    console.error('Healthcheck: Storefront API failed:', error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const HEALTHCHECK_QUERY = `#graphql
  query Healthcheck {
    shop {
      id
    }
  }
` as const;
