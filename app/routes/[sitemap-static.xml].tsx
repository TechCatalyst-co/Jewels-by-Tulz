import type {Route} from './+types/[sitemap-static.xml]';
import {siteOrigin} from '~/lib/seo';

/**
 * Custom storefront pages that Shopify's sitemap API doesn't know about.
 * Add a path here whenever a new indexable route file is created.
 */
const STATIC_PATHS = [
  '/',
  '/collections/all',
  '/collections',
  '/custom-jewelry',
  '/about',
  '/faq',
  '/contact',
  '/policies',
  '/policies/terms-and-privacy',
];

export function loader({request, context}: Route.LoaderArgs) {
  const origin = siteOrigin(request, context.env);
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
