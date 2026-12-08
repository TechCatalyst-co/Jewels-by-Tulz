import type {Route} from './+types/[sitemap-static.xml]';

/** Custom storefront pages that Shopify's sitemap API doesn't know about. */
const STATIC_PATHS = ['/', '/about', '/faq', '/contact', '/collections/all', '/policies/terms-and-privacy'];

export function loader({request}: Route.LoaderArgs) {
  const origin = new URL(request.url).origin;
  const urls = STATIC_PATHS.map(
    (path) => `  <url><loc>${origin}${path}</loc></url>`,
  ).join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`,
    {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': `max-age=${60 * 60 * 24}`,
      },
    },
  );
}
