import {Await, useLoaderData, Link} from 'react-router';
import type {Route} from './+types/_index';
import {Suspense} from 'react';
import type {RecommendedProductsQuery} from 'storefrontapi.generated';
import {ProductItem} from '~/components/ProductItem';
import {Hero} from '~/components/Hero';
import {PromoDiscountWidget} from '~/components/PromoDiscountWidget';
import {MockShopNotice} from '~/components/MockShopNotice';
import {FeaturedCollections} from '~/components/FeaturedCollections';
import {FeaturedCategories} from '~/components/FeaturedCategories';
import { HeroOptionA } from '~/components/HeroOptionA';
import { HeroOptionB } from '~/components/HeroOptionB';
import {getOrigin, seoMeta, siteJsonLd, SITE} from '~/lib/seo';

export const meta: Route.MetaFunction = ({matches}) => {
  const origin = getOrigin(matches);
  const root = matches.find((m) => m?.id === 'root')?.loaderData as
    | {logoUrl?: string}
    | undefined;
  return seoMeta({
    matches,
    title: `${SITE.name} | ${SITE.tagline}`,
    description:
      'Fine jewelry from a third-generation jeweler: natural and lab-grown diamonds, gemstones, gold rings, necklaces, earrings and custom designs, plus Jewels by Tulz Too gold-layered pieces.',
    path: '/',
    jsonLd: siteJsonLd(origin, root?.logoUrl),
  });
};

export async function loader(args: Route.LoaderArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  return {...deferredData, ...criticalData};
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context}: Route.LoaderArgs) {
  const [{collections}] = await Promise.all([
    context.storefront.query(FEATURED_COLLECTION_QUERY),
    // Add other queries here, so that they are loaded in parallel
  ]);

  return {
    isShopLinked: Boolean(context.env.PUBLIC_STORE_DOMAIN),
    featuredCollection: collections.nodes[0],
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  const recommendedProducts = context.storefront
    .query(RECOMMENDED_PRODUCTS_QUERY)
    .catch((error: Error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });

  return {
    recommendedProducts,
  };
}

export default function Homepage() {
  const data = useLoaderData<typeof loader>();
  const collectionUrl = data.featuredCollection
    ? `/collections/${data.featuredCollection.handle}`
    : '/collections/all';

  return (
    <div className="home">
      {data.isShopLinked ? null : <MockShopNotice />}
      <PromoDiscountWidget />
      <HeroOptionA collectionUrl={collectionUrl} />

      <div className="brand-promises" aria-label="Jewels by Tulz values">
        <p>Considered design</p>
        <span aria-hidden="true" />
        <p>Made for everyday</p>
        <span aria-hidden="true" />
        <p>Chosen to last</p>
      </div>

      <RecommendedProducts products={data.recommendedProducts} />

      <FeaturedCollections />

      <FeaturedCategories />

    </div>
  );
}

function RecommendedProducts({
  products,
}: {
  products: Promise<RecommendedProductsQuery | null>;
}) {
  return (
    <section
      className="recommended-products"
      aria-labelledby="recommended-products"
    >
      <div className="section-heading">
        <h2 id="recommended-products">New Arrivals</h2>
        <Link className="text-link" to="/collections/all">
          View all jewelry <span aria-hidden="true">→</span>
        </Link>
      </div>
      <Suspense fallback={<div>Loading...</div>}>
        <Await resolve={products}>
          {(response) => (
            <div className="recommended-products-grid">
              {response?.products.nodes.length
                ? response.products.nodes.map((product) => (
                    <ProductItem
                      key={product.id}
                      product={product}
                      loading="lazy"
                    />
                  ))
                : (
                    <p className="products-empty">
                      New pieces are on their way.
                    </p>
                  )}
            </div>
          )}
        </Await>
      </Suspense>
    </section>
  );
}

const FEATURED_COLLECTION_QUERY = `#graphql
  fragment FeaturedCollection on Collection {
    id
    title
    image {
      id
      url
      altText
      width
      height
    }
    handle
  }
  query FeaturedCollection($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collections(first: 1, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...FeaturedCollection
      }
    }
  }
` as const;

const RECOMMENDED_PRODUCTS_QUERY = `#graphql
  fragment RecommendedProduct on Product {
    id
    title
    handle
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
  }
  query RecommendedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 4, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...RecommendedProduct
      }
    }
  }
` as const;
