import type {Route} from './+types/[sitemap.xml]';
import {getSitemapIndex} from '@shopify/hydrogen';
import {siteOrigin} from '~/lib/seo';
import {rebaseSitemap} from '~/lib/sitemap';

export async function loader({
  request,
  context: {storefront, env},
}: Route.LoaderArgs) {
  const response = await rebaseSitemap(
    await getSitemapIndex({
      storefront,
      request,
      customChildSitemaps: ['/sitemap-static.xml'],
    }),
    request,
    siteOrigin(request, env),
  );

  response.headers.set('Cache-Control', `max-age=${60 * 60 * 24}`);

  return response;
}
