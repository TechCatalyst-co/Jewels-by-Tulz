import {Await, redirect, useLoaderData} from 'react-router';
import {Suspense} from 'react';
import type {Route} from './+types/products.$handle';
import type {ProductRecommendationsQuery} from 'storefrontapi.generated';
import {lineFromTags} from '~/lib/catalog/labels';
import {PRODUCT_LABELS_FRAGMENT} from '~/lib/fragments';
import {ProductLabels} from '~/components/ProductLabels';
import {
  getSelectedProductOptions,
  Analytics,
  useOptimisticVariant,
  getProductOptions,
  getAdjacentAndFirstAvailableVariants,
  useSelectedOptionInUrlParam,
} from '@shopify/hydrogen';
import {ProductPrice} from '~/components/ProductPrice';
import {ProductGallery} from '~/components/ProductGallery';
import {ProductForm} from '~/components/ProductForm';
import {ProductItem} from '~/components/ProductItem';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {WishlistButton} from '~/components/Wishlist';
import {breadcrumbJsonLd, cleanDescription, getOrigin, seoMeta, SITE} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data, matches}) => {
  const product = data?.product;
  if (!product) return seoMeta({matches, title: 'Product not found', noindex: true});
  const origin = getOrigin(matches);
  const path = `/products/${product.handle}`;
  const variant = product.selectedOrFirstAvailableVariant;
  const image = variant?.image ?? product.featuredImage;
  const description =
    product.seo?.description || product.description || `${product.title} from ${SITE.name}.`;
  const images = [product.featuredImage?.url, ...product.images.nodes.map((i) => i.url)]
    .filter((u, i, arr): u is string => Boolean(u) && arr.indexOf(u) === i)
    .slice(0, 8);

  return seoMeta({
    matches,
    title: product.seo?.title || product.title,
    description,
    path,
    image: image?.url,
    imageAlt: image?.altText ?? product.title,
    type: 'product',
    extra: variant
      ? [
          {property: 'product:price:amount', content: variant.price.amount},
          {property: 'product:price:currency', content: variant.price.currencyCode},
          {
            property: 'product:availability',
            content: variant.availableForSale ? 'in stock' : 'out of stock',
          },
        ]
      : [],
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': `${origin}${path}#product`,
        name: product.title,
        description: cleanDescription(product.description, 5000),
        url: `${origin}${path}`,
        image: images,
        sku: variant?.sku || undefined,
        // Shopify defaults the vendor to the store name ("My Store") until it's set.
        brand: {
          '@type': 'Brand',
          name:
            product.vendor && product.vendor !== 'My Store' ? product.vendor : SITE.name,
        },
        ...(product.productType ? {category: product.productType} : {}),
        ...(variant
          ? {
              offers: {
                '@type': 'Offer',
                url: `${origin}${path}`,
                price: variant.price.amount,
                priceCurrency: variant.price.currencyCode,
                availability: variant.availableForSale
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
                itemCondition: 'https://schema.org/NewCondition',
                seller: {'@id': `${origin}/#organization`},
              },
            }
          : {}),
      },
      breadcrumbJsonLd(origin, [
        {name: 'Shop', path: '/collections/all'},
        {name: product.title, path},
      ]),
    ],
  });
};

export async function loader(args: Route.LoaderArgs) {
  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);
  // Start recommendations after the critical product query, without awaiting them.
  const deferredData = loadDeferredData(args, criticalData.product);

  return {...deferredData, ...criticalData};
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const {storefront} = context;

  if (!handle) {
    throw new Error('Expected product handle to be defined');
  }

  const [{product}] = await Promise.all([
    storefront.query(PRODUCT_QUERY, {
      variables: {handle, selectedOptions: getSelectedProductOptions(request)},
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  if (!product?.id) {
    throw new Response(null, {status: 404});
  }

  // The API handle might be localized, so redirect to the localized handle
  redirectIfHandleIsLocalized(request, {handle, data: product});

  return {
    product,
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData(
  {context}: Route.LoaderArgs,
  product: NonNullable<Awaited<ReturnType<typeof loadCriticalData>>['product']>,
) {
  const recommendations = context.storefront
    .query(PRODUCT_RECOMMENDATIONS_QUERY, {
      variables: {productId: product.id},
      cache: context.storefront.CacheShort(),
    })
    .catch((error: Error) => {
      console.error('Unable to load product recommendations:', error);
      return null;
    });

  return {recommendations};
}

export default function Product() {
  const {product, recommendations} = useLoaderData<typeof loader>();

  // Optimistically selects a variant with given available variant information
  const selectedVariant = useOptimisticVariant(
    product.selectedOrFirstAvailableVariant,
    getAdjacentAndFirstAvailableVariants(product),
  );

  // Sets the search param to the selected variant without navigation
  // only when no search params are set in the url
  useSelectedOptionInUrlParam(selectedVariant.selectedOptions);

  // Get the product options array
  const productOptions = getProductOptions({
    ...product,
    selectedOrFirstAvailableVariant: selectedVariant,
  });

  const {title, descriptionHtml} = product;

  return (
    <>
    <div className="product">
      <ProductGallery
        key={product.id}
        images={product.images.nodes}
        variantImage={selectedVariant?.image}
        title={title}
      />
      <div className="product-main">
        <h1 className="product-title">{title}</h1>
        <ProductLabels product={product} variant="page" />
        <ProductPrice
          price={selectedVariant?.price}
          compareAtPrice={selectedVariant?.compareAtPrice}
        />
        <ProductForm
          productOptions={productOptions}
          selectedVariant={selectedVariant}
          secondaryAction={
            <WishlistButton
              product={{
                id: product.id,
                handle: product.handle,
                title: product.title,
                imageUrl: selectedVariant?.image?.url,
                imageAlt: selectedVariant?.image?.altText,
                imageWidth: selectedVariant?.image?.width,
                imageHeight: selectedVariant?.image?.height,
              }}
            />
          }
        />
        {descriptionHtml ? (
          <section
            className="product-description"
            aria-labelledby="product-description-title"
          >
            <h2 id="product-description-title">Description</h2>
            <div
              className="product-description-body"
              dangerouslySetInnerHTML={{__html: descriptionHtml}}
            />
          </section>
        ) : null}
      </div>
      <Analytics.ProductView
        data={{
          products: [
            {
              id: product.id,
              title: product.title,
              price: selectedVariant?.price.amount || '0',
              vendor: product.vendor,
              variantId: selectedVariant?.id || '',
              variantTitle: selectedVariant?.title || '',
              quantity: 1,
            },
          ],
        }}
      />
    </div>
    <Suspense>
      <Await resolve={recommendations}>
        {(response) => (
          <ProductRecommendations
            response={response}
            currentProductId={product.id}
            currentTags={product.tags}
          />
        )}
      </Await>
    </Suspense>
    </>
  );
}

function ProductRecommendations({
  response,
  currentProductId,
  currentTags,
}: {
  response: ProductRecommendationsQuery | null;
  currentProductId: string;
  currentTags: string[];
}) {
  // Recommend only within the product's own line (fine / silver / too), so
  // Fine Jewelry never suggests Jewels by Tulz Too, and the reverse.
  const currentLine = lineFromTags(currentTags);
  if (!currentLine) return null;

  const seen = new Set([currentProductId]);
  const products = (response?.productRecommendations ?? [])
    .filter((product) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return lineFromTags(product.tags) === currentLine;
    })
    .slice(0, 4);

  if (!products.length) return null;

  return (
    <section
      className="product-recommendations"
      aria-labelledby="product-recommendations-title"
    >
      <div className="section-heading">
        <h2 id="product-recommendations-title">You may also like</h2>
      </div>
      <div className="product-recommendations-grid">
        {products.map((recommendedProduct) => (
          <ProductItem
            key={recommendedProduct.id}
            product={recommendedProduct}
            loading="lazy"
          />
        ))}
      </div>
    </section>
  );
}

const PRODUCT_VARIANT_FRAGMENT = `#graphql
  fragment ProductVariant on ProductVariant {
    availableForSale
    compareAtPrice {
      amount
      currencyCode
    }
    id
    image {
      __typename
      id
      url
      altText
      width
      height
    }
    price {
      amount
      currencyCode
    }
    product {
      title
      handle
    }
    selectedOptions {
      name
      value
    }
    sku
    title
    unitPrice {
      amount
      currencyCode
    }
  }
` as const;

const PRODUCT_FRAGMENT = `#graphql
  fragment Product on Product {
    id
    title
    vendor
    tags
    ...ProductLabels
    handle
    descriptionHtml
    description
    productType
    featuredImage {
      url
      altText
      width
      height
    }
    images(first: 20) {
      nodes {
        __typename
        id
        url
        altText
        width
        height
      }
    }
    encodedVariantExistence
    encodedVariantAvailability
    options {
      name
      optionValues {
        name
        firstSelectableVariant {
          ...ProductVariant
        }
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
      }
    }
    selectedOrFirstAvailableVariant(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
      ...ProductVariant
    }
    adjacentVariants (selectedOptions: $selectedOptions) {
      ...ProductVariant
    }
    seo {
      description
      title
    }
  }
  ${PRODUCT_VARIANT_FRAGMENT}
  ${PRODUCT_LABELS_FRAGMENT}
` as const;

const PRODUCT_QUERY = `#graphql
  query Product(
    $country: CountryCode
    $handle: String!
    $language: LanguageCode
    $selectedOptions: [SelectedOptionInput!]!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      ...Product
    }
  }
  ${PRODUCT_FRAGMENT}
` as const;

const PRODUCT_RECOMMENDATIONS_QUERY = `#graphql
  query ProductRecommendations(
    $country: CountryCode
    $language: LanguageCode
    $productId: ID!
  ) @inContext(country: $country, language: $language) {
    productRecommendations(productId: $productId, intent: RELATED) {
      id
      handle
      title
      tags
      ...ProductLabels
      featuredImage {
        id
        url
        altText
        width
        height
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
    }
  }
  ${PRODUCT_LABELS_FRAGMENT}
` as const;
