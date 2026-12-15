import type {Route} from './+types/sitemap.$type.$page[.xml]';
import {getSitemap} from '@shopify/hydrogen';
import {siteOrigin} from '~/lib/seo';
import {NON_CANONICAL_PATHS, rebaseSitemap} from '~/lib/sitemap';

export async function loader({
  request,
  params,
  context: {storefront, env},
}: Route.LoaderArgs) {
  const response = await getSitemap({
    storefront,
    request,
    params,
    // The storefront has no locale-prefixed routes, so only list canonical URLs.
    locales: [],
    getLink: ({type, baseUrl, handle}) => `${baseUrl}/${type}/${handle}`,
  });

  // Blogs without articles render as noindex, so leave them out of the sitemap.
  let emptyBlogs = new Set<string>();
  if (params.type === 'blogs') {
    const data = await storefront
      .query(BLOG_ARTICLE_COUNT_QUERY, {cache: storefront.CacheLong()})
      .catch(() => null);
    emptyBlogs = new Set(
      data?.blogs.nodes
        .filter((b) => b.articles.nodes.length === 0)
        .map((b) => `/blogs/${b.handle}`) ?? [],
    );
  }

  const rebased = await rebaseSitemap(
    response,
    request,
    siteOrigin(request, env),
    (path) => NON_CANONICAL_PATHS.has(path) || emptyBlogs.has(path),
  );
  rebased.headers.set('Cache-Control', `max-age=${60 * 60 * 24}`);

  return rebased;
}

const BLOG_ARTICLE_COUNT_QUERY = `#graphql
  query SitemapBlogArticleCount {
    blogs(first: 50) {
      nodes {
        handle
        articles(first: 1) {
          nodes {
            id
          }
        }
      }
    }
  }
` as const;
