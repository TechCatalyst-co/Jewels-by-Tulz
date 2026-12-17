import type {Route} from './+types/sitemap.$type.$page[.xml]';
import {getSitemap} from '@shopify/hydrogen';
import {siteOrigin} from '~/lib/seo';
import {BOILERPLATE_PAGE_HANDLES, NON_CANONICAL_PATHS, rebaseSitemap} from '~/lib/sitemap';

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

  // Empty blogs and empty collections render as noindex (and the menu hides
  // empty collections), so leave them out of the sitemap.
  let empty = new Set<string>();
  if (params.type === 'blogs') {
    const data = await storefront
      .query(BLOG_ARTICLE_COUNT_QUERY, {cache: storefront.CacheLong()})
      .catch(() => null);
    empty = new Set(
      data?.blogs.nodes
        .filter((b) => b.articles.nodes.length === 0)
        .map((b) => `/blogs/${b.handle}`) ?? [],
    );
  }
  if (params.type === 'collections') {
    empty = await emptyCollectionPaths(storefront);
  }

  const rebased = await rebaseSitemap(
    response,
    request,
    siteOrigin(request, env),
    (path) =>
      NON_CANONICAL_PATHS.has(path) ||
      empty.has(path) ||
      BOILERPLATE_PAGE_HANDLES.has(path.replace(/^\/pages\//, '')),
  );
  rebased.headers.set('Cache-Control', `max-age=${60 * 60 * 24}`);

  return rebased;
}

async function emptyCollectionPaths(
  storefront: Route.LoaderArgs['context']['storefront'],
) {
  const paths = new Set<string>();
  let after: string | undefined;
  // Bounded loop: 20 pages x 250 collections.
  for (let i = 0; i < 20; i++) {
    const data = await storefront
      .query(COLLECTION_PRODUCT_COUNT_QUERY, {
        variables: {after},
        cache: storefront.CacheLong(),
      })
      .catch(() => null);
    // On failure keep every collection listed rather than drop real pages.
    if (!data) return new Set<string>();
    for (const c of data.collections.nodes) {
      if (c.products.nodes.length === 0) paths.add(`/collections/${c.handle}`);
    }
    if (!data.collections.pageInfo.hasNextPage) break;
    after = data.collections.pageInfo.endCursor ?? undefined;
  }
  return paths;
}

const COLLECTION_PRODUCT_COUNT_QUERY = `#graphql
  query SitemapCollectionProductCount($after: String) {
    collections(first: 250, after: $after) {
      nodes {
        handle
        products(first: 1) {
          nodes {
            id
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
` as const;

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
