import {Suspense} from 'react';
import {Await, useLoaderData, useLocation, useNavigation} from 'react-router';
import type {Route} from './+types/collections.all';
import {getPaginationVariables} from '@shopify/hydrogen';
import type {
  ProductFilter,
  ProductSortKeys,
} from '@shopify/hydrogen/storefront-api-types';
import {CollectionPagination} from '~/components/CollectionPagination';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {CollectionFilters, ActiveFilterChips} from '~/components/CollectionFilters';
import {ProductItem} from '~/components/ProductItem';
import {PRODUCT_LABELS_FRAGMENT} from '~/lib/fragments';
import type {ProductItemFragment} from 'storefrontapi.generated';
import {breadcrumbJsonLd, getOrigin, seoMeta} from '~/lib/seo';
import {PAGE_SIZE, parsePage, withPage} from '~/lib/pagination';

export const meta: Route.MetaFunction = ({matches, location}) =>
  seoMeta({
    matches,
    title: 'Shop All Jewelry',
    description:
      'Shop all Jewels by Tulz jewelry: rings, necklaces, chains, earrings and bracelets in fine gold, diamonds and gemstones, plus Jewels by Tulz Too gold-layered pieces.',
    path: '/collections/all',
    noindex: location.search.length > 1,
    jsonLd: [breadcrumbJsonLd(getOrigin(matches), [{name: 'Shop', path: '/collections/all'}])],
  });

export async function loader({context, request}: Route.LoaderArgs) {
  const {storefront} = context;
  const url = new URL(request.url);
  const paginationVariables = getPaginationVariables(request, {pageBy: PAGE_SIZE});
  const activeFilters = getCollectionFilters(url.searchParams);
  const sort = getCollectionSort(url.searchParams);
  const productQuery = buildProductSearchQuery(activeFilters);
  const filterMetadata = loadCollectionFilterMetadata(storefront).catch(
    (error: unknown) => {
      console.error(error);
      return {productTypes: [], productTypesWithSizeOption: []};
    },
  );
  const {products} = await storefront.query(CATALOG_QUERY, {
    variables: {
      ...paginationVariables,
      query: productQuery || undefined,
      sortKey: sort.key,
      reverse: sort.reverse,
    },
  });

  // The Storefront API has no product total, so count matching products in a
  // deferred scan; the page renders first and the "of N" fills in when ready.
  const totalPages: Promise<number | null> = countCatalogProducts(storefront, productQuery)
    .then((count) => Math.max(1, Math.ceil(count / PAGE_SIZE)))
    .catch((error: unknown) => {
      console.error(error);
      return null;
    });
  const currentPage = products.pageInfo.hasPreviousPage
    ? parsePage(url.searchParams.get('page'))
    : 1;

  return {
    products,
    totalPages,
    currentPage,
    filterMetadata,
    activeFilters,
    sortBy: sort.value,
    preservedParams: Array.from(url.searchParams).filter(
      ([key]) =>
        key !== 'filter' &&
        !key.startsWith('filter.') &&
        key !== 'after' &&
        key !== 'before' &&
        key !== 'direction' &&
        key !== 'cursor' &&
        key !== 'page' &&
        key !== 'sort_by',
    ),
  };
}

async function countCatalogProducts(
  storefront: Route.LoaderArgs['context']['storefront'],
  query: string,
) {
  let count = 0;
  let after: string | undefined;

  while (true) {
    const {products} = await storefront.query(CATALOG_COUNT_QUERY, {
      cache: storefront.CacheShort(),
      variables: {first: 250, after, query: query || undefined},
    });

    count += products.nodes.length;
    if (!products.pageInfo.hasNextPage) break;
    after = products.pageInfo.endCursor ?? undefined;
    if (!after) break;
  }

  return count;
}

export default function AllCollection() {
  const {
    products,
    totalPages,
    currentPage,
    filterMetadata,
    activeFilters,
    sortBy,
    preservedParams,
  } = useLoaderData<typeof loader>();
  const location = useLocation();
  const navigation = useNavigation();
  const isLoading = navigation.state !== 'idle' && navigation.location?.pathname === location.pathname;

  return (
    <div className="collection">
      <div className="collection-header">
        <h1>Shop All Jewelry</h1>
      </div>
      <div className="collection-browse">
        <Suspense fallback={<CollectionFiltersLoading />}>
          <Await resolve={filterMetadata}>
            {({productTypes, productTypesWithSizeOption}) => (
              <CollectionFilters
                action="/collections/all"
                collectionTitle="All Jewelry"
                filters={CATALOG_FILTERS}
                productTypes={productTypes}
                productTypesWithSizeOption={productTypesWithSizeOption}
                activeFilters={activeFilters}
                sortBy={sortBy}
                preservedParams={preservedParams}
              />
            )}
          </Await>
        </Suspense>
        <section
          className={`collection-results${isLoading ? ' is-loading' : ''}`}
          aria-busy={isLoading}
        >
          <ActiveFilterChips
            action="/collections/all"
            collectionTitle="All Jewelry"
            filters={CATALOG_FILTERS}
            activeFilters={activeFilters}
          />
          <PaginatedResourceSection<ProductItemFragment>
            connection={products}
            resourcesClassName="products-grid"
            showNavigation={false}
            footerControls={({hasPreviousPage, hasNextPage, previousPageUrl, nextPageUrl}) => {
              const pagination = (pages?: number) => (
                <CollectionPagination
                  hasPreviousPage={hasPreviousPage}
                  hasNextPage={hasNextPage}
                  previousPageUrl={withPage(previousPageUrl, currentPage - 1)}
                  nextPageUrl={withPage(nextPageUrl, currentPage + 1)}
                  currentPage={currentPage}
                  totalPages={pages}
                  className="collection-pagination--bottom"
                />
              );
              return (
                <Suspense fallback={pagination()}>
                  <Await resolve={totalPages}>
                    {(pages) => pagination(pages ?? undefined)}
                  </Await>
                </Suspense>
              );
            }}
          >
            {({node: product, index}) => (
              <ProductItem
                key={product.id}
                product={product}
                loading={index < 8 ? 'eager' : undefined}
              />
            )}
          </PaginatedResourceSection>
        </section>
      </div>
    </div>
  );
}

function CollectionFiltersLoading() {
  return (
    <aside className="collection-filter-panel" aria-label="Collection filters" aria-busy="true">
      <h2>Filter and sort</h2>
      <p className="collection-loading">Preparing filters…</p>
    </aside>
  );
}

function getCollectionFilters(searchParams: URLSearchParams): ProductFilter[] {
  const filters: ProductFilter[] = [];
  const price: {min?: number; max?: number} = {};
  const minPriceValue = searchParams.get('filter.v.price.gte');
  const maxPriceValue = searchParams.get('filter.v.price.lte');
  const minPrice = Number(minPriceValue);
  const maxPrice = Number(maxPriceValue);
  if (minPriceValue?.trim() && Number.isFinite(minPrice) && minPrice >= 0) {
    price.min = minPrice;
  }
  if (maxPriceValue?.trim() && Number.isFinite(maxPrice) && maxPrice >= 0) {
    price.max = maxPrice;
  }
  if (price.min != null || price.max != null) filters.push({price});

  for (const value of searchParams.getAll('filter')) {
    try {
      const parsed = JSON.parse(value) as ProductFilter;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) filters.push(parsed);
    } catch {
      // Ignore malformed filter values from the URL.
    }
  }

  const available = searchParams.get('filter.v.availability');
  if (available === '0' || available === '1') {
    filters.push({available: available === '1'});
  }
  for (const [key, value] of searchParams) {
    const option = key.match(/^filter\.v\.option\.(.+)$/);
    if (option && value) {
      filters.push({variantOption: {name: option[1].replace(/-/g, ' '), value}});
    }
  }
  return filters;
}

function quoteSearchValue(value: string) {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
}

function buildProductSearchQuery(filters: ProductFilter[]) {
  const conditions: string[] = [];
  for (const filter of filters) {
    if (filter.productType) {
      conditions.push(`product_type:${quoteSearchValue(filter.productType)}`);
    } else if (filter.productVendor) {
      conditions.push(`vendor:${quoteSearchValue(filter.productVendor)}`);
    } else if (filter.tag) {
      conditions.push(`tag:${quoteSearchValue(filter.tag)}`);
    } else if (filter.available != null) {
      conditions.push(`available_for_sale:${filter.available}`);
    } else if (filter.price) {
      if (filter.price.min != null) conditions.push(`variants.price:>=${filter.price.min}`);
      if (filter.price.max != null) conditions.push(`variants.price:<=${filter.price.max}`);
    }
  }
  return conditions.join(' AND ');
}

const CATALOG_FILTERS = [
  {id: 'filter.p.price', label: 'Price', type: 'PRICE_RANGE', values: []},
  {
    id: 'filter.v.availability',
    label: 'Availability',
    type: 'BOOLEAN',
    values: [
      {id: 'available-for-sale', label: 'In stock', count: 1, input: '{"available":true}'},
      {id: 'not-available-for-sale', label: 'Out of stock', count: 1, input: '{"available":false}'},
    ],
  },
];

const SORT_OPTIONS: Array<{
  label: string;
  value: string;
  key: ProductSortKeys;
  reverse: boolean;
}> = [
  {label: 'Featured', value: 'collection-default', key: 'ID', reverse: false},
  {label: 'Best selling', value: 'best-selling', key: 'BEST_SELLING', reverse: false},
  {label: 'Price: low to high', value: 'price-ascending', key: 'PRICE', reverse: false},
  {label: 'Price: high to low', value: 'price-descending', key: 'PRICE', reverse: true},
  {label: 'Alphabetically: A to Z', value: 'title-ascending', key: 'TITLE', reverse: false},
  {label: 'Alphabetically: Z to A', value: 'title-descending', key: 'TITLE', reverse: true},
  {label: 'Date: old to new', value: 'created-ascending', key: 'CREATED_AT', reverse: false},
  {label: 'Date: new to old', value: 'created-descending', key: 'CREATED_AT', reverse: true},
];

function getCollectionSort(searchParams: URLSearchParams) {
  return SORT_OPTIONS.find((option) => option.value === searchParams.get('sort_by')) ?? SORT_OPTIONS[0];
}

async function loadCollectionFilterMetadata(
  storefront: Route.LoaderArgs['context']['storefront'],
) {
  const productTypes = new Set<string>();
  const productTypesWithSizeOption = new Set<string>();
  let after: string | undefined;

  while (true) {
    const {products} = await storefront.query(CATALOG_FILTER_METADATA_QUERY, {
      cache: storefront.CacheLong(),
      variables: {first: 250, after},
    });

    for (const product of products.nodes) {
      if (!product.productType) continue;
      productTypes.add(product.productType);
      if (product.options.some((option) => option.name.toLowerCase() === 'size')) {
        productTypesWithSizeOption.add(product.productType);
      }
    }

    if (!products.pageInfo.hasNextPage) break;
    after = products.pageInfo.endCursor ?? undefined;
    if (!after) break;
  }

  return {
    productTypes: Array.from(productTypes).sort((first, second) =>
      first.localeCompare(second, undefined, {numeric: true}),
    ),
    productTypesWithSizeOption: Array.from(productTypesWithSizeOption),
  };
}

const PRODUCT_ITEM_FRAGMENT = `#graphql
  fragment AllCollectionMoneyItem on MoneyV2 {
    amount
    currencyCode
  }
  fragment AllCollectionProductItem on Product {
    id
    ...ProductLabels
    handle
    title
    featuredImage {
      id
      altText
      url
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...AllCollectionMoneyItem
      }
      maxVariantPrice {
        ...AllCollectionMoneyItem
      }
    }
  }
  ${PRODUCT_LABELS_FRAGMENT}
` as const;

const CATALOG_COUNT_QUERY = `#graphql
  query CatalogCount(
    $country: CountryCode
    $language: LanguageCode
    $first: Int!
    $after: String
    $query: String
  ) @inContext(country: $country, language: $language) {
    products(first: $first, after: $after, query: $query) {
      nodes {
        id
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
` as const;

const CATALOG_QUERY = `#graphql
  ${PRODUCT_ITEM_FRAGMENT}
  query Catalog(
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
    $query: String
    $sortKey: ProductSortKeys
    $reverse: Boolean
  ) @inContext(country: $country, language: $language) {
    products(
      first: $first
      last: $last
      before: $startCursor
      after: $endCursor
      query: $query
      sortKey: $sortKey
      reverse: $reverse
    ) {
      nodes {
        ...AllCollectionProductItem
      }
      pageInfo {
        hasPreviousPage
        hasNextPage
        startCursor
        endCursor
      }
    }
  }
` as const;

const CATALOG_FILTER_METADATA_QUERY = `#graphql
  query CatalogFilterMetadata(
    $first: Int!
    $after: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, after: $after) {
      nodes {
        productType
        options {
          name
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
` as const;
