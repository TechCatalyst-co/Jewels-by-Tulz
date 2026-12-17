/**
 * Sitemap helpers. Hydrogen builds sitemap URLs from the request origin; these
 * rewrite them to the canonical production origin and drop URLs that are not
 * canonical, indexable pages (redirects, duplicates, empty listings).
 */

/** Rewrite every <loc> from the request origin to the canonical origin. */
export async function rebaseSitemap(
  response: Response,
  request: Request,
  canonicalOrigin: string,
  exclude: (path: string) => boolean = () => false,
) {
  const requestOrigin = new URL(request.url).origin;
  let xml = await response.text();

  // Drop excluded <url> entries (and <sitemap> entries in an index).
  xml = xml.replace(/<(url|sitemap)>[\s\S]*?<\/\1>\s*/g, (block) => {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) return block;
    const path = loc.replace(/^https?:\/\/[^/]+/, '') || '/';
    return exclude(path) ? '' : block;
  });

  if (requestOrigin !== canonicalOrigin) xml = xml.split(requestOrigin).join(canonicalOrigin);

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(xml, {status: response.status, headers});
}

/**
 * Shopify resources that exist but should not be listed: the hidden homepage
 * collection (redirects to /collections/all) and the Shopify contact page
 * (redirects to /contact).
 */
export const NON_CANONICAL_PATHS = new Set(['/collections/frontpage', '/pages/contact']);

/**
 * Shopify pages whose text is the same boilerplate on every Shopify store.
 * They stay reachable for visitors but are noindex and left out of sitemaps.
 */
export const BOILERPLATE_PAGE_HANDLES = new Set(['data-sharing-opt-out']);
