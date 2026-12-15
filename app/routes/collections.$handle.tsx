import {Await, Link, redirect, useLoaderData, useLocation, useNavigation} from 'react-router';
import {Suspense} from 'react';
import type {Route} from './+types/collections.$handle';
import {Analytics, getPaginationVariables} from '@shopify/hydrogen';
import type {
  ProductCollectionSortKeys,
  ProductFilter,
} from '@shopify/hydrogen/storefront-api-types';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {CollectionPagination} from '~/components/CollectionPagination';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {PAGE_SIZE, parsePage, withPage} from '~/lib/pagination';
import {ProductItem} from '~/components/ProductItem';
import {
  CategoryTiles,
  CategoryTilesLoading,
  type CategoryTileGroup,
} from '~/components/CategoryTiles';
import {categoryGroupsFor} from '~/lib/catalog/menu';
import {PRODUCT_LABELS_FRAGMENT} from '~/lib/fragments';
import {
  ActiveFilterChips,
  CollectionFilters,
  getClearFiltersUrl,
} from '~/components/CollectionFilters';
import type {ProductItemFragment} from 'storefrontapi.generated';
import {breadcrumbJsonLd, cleanDescription, getOrigin, seoMeta, SITE} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data, matches, location}) => {
  const collection = data?.collection;
  if (!collection) return seoMeta({matches, title: 'Collection not found', noindex: true});
  const origin = getOrigin(matches);
  const path = `/collections/${collection.handle}`;
  // Filtered, sorted and paginated variants are thin duplicates of the base
  // collection: keep them out of the index but let crawlers follow links.
  const isVariantUrl = location.search.length > 1;
  return seoMeta({
    matches,
    title:
      collection.seo?.title ||
      (/jewel/i.test(collection.title) ? collection.title : `${collection.title} Jewelry`),
    description:
      collection.seo?.description ||
      collection.description ||
      `Shop ${collection.title.toLowerCase()} from ${SITE.name}, a third-generation fine jeweler.`,
    path,
    image: collection.image?.url,
    imageAlt: collection.image?.altText ?? collection.title,
    // An empty collection is a thin page (the menu hides it too): keep it out
    // of the index until it has products.
    noindex: isVariantUrl || collection.products.nodes.length === 0,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: collection.title,
        url: `${origin}${path}`,
        description: cleanDescription(collection.description, 500),
        isPartOf: {'@id': `${origin}/#website`},
      },
      breadcrumbJsonLd(origin, [
        {name: 'Collections', path: '/collections'},
        {name: collection.title, path},
      ]),
    ],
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
async function loadCriticalData({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const {storefront} = context;

  if (!handle) {
    throw redirect('/collections');
  }

  // Shopify's built-in "Home page" collection is always empty here.
  if (handle === 'frontpage') {
    throw redirect('/collections/all', 301);
  }

  const url = new URL(request.url);
  const paginationVariables = getPaginationVariables(request, {pageBy: PAGE_SIZE});
  const activeFilters = getCollectionFilters(url.searchParams);
  const sort = getCollectionSort(url.searchParams);
  // Only block on the first product page. The collection-wide sizing scan is
  // returned as deferred data below so its sequential pages don't delay render.
  const {collection: firstCollection} = await storefront.query(COLLECTION_QUERY, {
    variables: {
      handle,
      ...paginationVariables,
      filters: activeFilters.length ? activeFilters : undefined,
      sortKey: sort.key,
      reverse: sort.reverse,
    },
  });

  if (!firstCollection) {
    throw new Response(`Collection ${handle} not found`, {
      status: 404,
    });
  }

  const hasProductTypeFacet = firstCollection.products.filters.some((filter) =>
    filter.values.some((value) => {
      return Boolean(
        typeof value.input === 'string' &&
          parseProductFilter(value.input)?.productType,
      );
    }),
  );
  const filterSizingData = loadCollectionFilterMetadata(storefront, handle)
    .then((sizingData) => ({
      productTypes: sizingData.productTypes,
      productTypesWithSizeOption: sizingData.productTypesWithSizeOption,
    }))
    .catch((error: unknown) => {
      // Filter metadata is optional; keep the collection usable if its scan fails.
      console.error(error);
      return {productTypes: [], productTypesWithSizeOption: []};
    });
  const activeProductType = activeFilters.find((filter) => filter.productType)?.productType;
  const typeFilteredPagination =
    activeProductType && !hasProductTypeFacet
      ? await loadProductsByType({
          storefront,
          handle,
          productType: activeProductType,
          filters: activeFilters.filter((filter) => !filter.productType),
          sortKey: sort.key,
          reverse: sort.reverse,
          page: parsePage(url.searchParams.get('type_page')),
        })
      : undefined;

  redirectIfHandleIsLocalized(request, {handle, data: firstCollection});

  // The Storefront API has no product total, so count matching products in a
  // deferred scan; the page renders first and the "of N" fills in when ready.
  const totalPages: Promise<number | null> = typeFilteredPagination
    ? Promise.resolve(typeFilteredPagination.totalPages)
    : countCollectionProducts(storefront, handle, activeFilters)
        .then((count) => Math.max(1, Math.ceil(count / PAGE_SIZE)))
        .catch((error: unknown) => {
          console.error(error);
          return null;
        });
  const currentPage = firstCollection.products.pageInfo.hasPreviousPage
    ? parsePage(url.searchParams.get('page'))
    : 1;

  return {
    collection: firstCollection,
    filterSizingData,
    typeFilteredPagination,
    totalPages,
    currentPage,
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
        key !== 'type_page' &&
        key !== 'page' &&
        key !== 'sort_by',
    ),
  };
}

async function countCollectionProducts(
  storefront: Route.LoaderArgs['context']['storefront'],
  handle: string,
  filters: ProductFilter[],
) {
  let count = 0;
  let after: string | undefined;

  while (true) {
    const {collection} = await storefront.query(COLLECTION_PRODUCT_COUNT_QUERY, {
      cache: storefront.CacheShort(),
      variables: {
        handle,
        first: 250,
        after,
        filters: filters.length ? filters : undefined,
      },
    });
    if (!collection) break;

    count += collection.products.nodes.length;
    if (!collection.products.pageInfo.hasNextPage) break;
    after = collection.products.pageInfo.endCursor ?? undefined;
    if (!after) break;
  }

  return count;
}

async function loadProductsByType({
  storefront,
  handle,
  productType,
  filters,
  sortKey,
  reverse,
  page,
}: {
  storefront: Route.LoaderArgs['context']['storefront'];
  handle: string;
  productType: string;
  filters: ProductFilter[];
  sortKey: ProductCollectionSortKeys;
  reverse: boolean;
  page: number;
}) {
  const pageSize = PAGE_SIZE;
  const matches: ProductItemFragment[] = [];
  let after: string | undefined;
  let hasNextPage = true;

  // Scan the whole collection so the total page count is known.
  while (hasNextPage) {
    const {collection} = await storefront.query(COLLECTION_TYPE_PRODUCTS_QUERY, {
      cache: storefront.CacheShort(),
      variables: {
        handle,
        first: 250,
        after,
        filters: filters.length ? filters : undefined,
        sortKey,
        reverse,
      },
    });
    if (!collection) break;

    for (const edge of collection.products.edges) {
      if (edge.node.productType === productType) matches.push(edge.node);
    }

    hasNextPage = collection.products.pageInfo.hasNextPage;
    after = collection.products.pageInfo.endCursor ?? undefined;
    if (!after) hasNextPage = false;
  }

  const offset = (page - 1) * pageSize;
  return {
    page,
    nodes: matches.slice(offset, offset + pageSize),
    hasPreviousPage: page > 1,
    hasNextPage: matches.length > offset + pageSize,
    totalPages: Math.max(1, Math.ceil(matches.length / pageSize)),
  };
}

async function loadCollectionFilterMetadata(
  storefront: Route.LoaderArgs['context']['storefront'],
  handle: string,
) {
  const productTypes = new Set<string>();
  const productTypesWithSizeOption = new Set<string>();
  let after: string | undefined;

  while (true) {
    const {collection} = await storefront.query(COLLECTION_PRODUCT_TYPES_QUERY, {
      cache: storefront.CacheLong(),
      // Only fetch productType while scanning the collection. Variant and
      // option data made the filter metadata query unnecessarily expensive.
      variables: {handle, first: 250, after},
    });
    if (!collection) break;

    for (const product of collection.products.nodes) {
      if (!product.productType) continue;
      productTypes.add(product.productType);
      if (
        product.options.some(
          (option: {name: string}) => option.name.toLowerCase() === 'size',
        )
      ) {
        productTypesWithSizeOption.add(product.productType);
      }
    }

    if (!collection.products.pageInfo.hasNextPage) break;
    after = collection.products.pageInfo.endCursor ?? undefined;
    if (!after) break;
  }

  return {
    productTypes: Array.from(productTypes).sort((first, second) =>
      first.localeCompare(second, undefined, {numeric: true}),
    ),
    productTypesWithSizeOption: Array.from(productTypesWithSizeOption),
  };
}

function getCollectionFilters(searchParams: URLSearchParams) {
  const filters: ProductFilter[] = [];
  const minimumPrice = searchParams.get('filter.v.price.gte');
  const maximumPrice = searchParams.get('filter.v.price.lte');
  const priceFilter: {min?: number; max?: number} = {};

  if (minimumPrice?.trim()) {
    const value = Number(minimumPrice);
    if (Number.isFinite(value) && value >= 0) priceFilter.min = value;
  }
  if (maximumPrice?.trim()) {
    const value = Number(maximumPrice);
    if (Number.isFinite(value) && value >= 0) priceFilter.max = value;
  }
  if (priceFilter.min != null || priceFilter.max != null) {
    filters.push({price: priceFilter});
  }

  for (const value of searchParams.getAll('filter')) {
    const filter = parseProductFilter(value);
    if (filter && !filters.some((active) => filtersMatch(active, filter))) {
      filters.push(filter);
    }
  }

  for (const [parameter, value] of searchParams) {
    if (parameter === 'filter.v.availability' && (value === '0' || value === '1')) {
      const filter = {available: value === '1'};
      if (!filters.some((active) => filtersMatch(active, filter))) filters.push(filter);
      continue;
    }

    const option = parameter.match(/^filter\.v\.option\.(.+)$/);
    if (!option || !value) continue;

    const name = option[1].replace(/-/g, ' ').toLowerCase();
    const filter = {variantOption: {name, value}};
    if (!filters.some((active) => filtersMatch(active, filter))) filters.push(filter);
  }

  return filters;
}

function parseProductFilter(value: string): ProductFilter | undefined {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;

    const entries = Object.entries(parsed);
    if (entries.length !== 1) return;

    const [key, filterValue] = entries[0];
    if (!filterValue || typeof filterValue !== 'object' || Array.isArray(filterValue)) {
      if (
        (key === 'available' && typeof filterValue === 'boolean') ||
        (['productType', 'productVendor', 'tag'].includes(key) &&
          typeof filterValue === 'string' &&
          filterValue.length > 0)
      ) {
        return parsed as ProductFilter;
      }
      return;
    }

    if (key === 'variantOption') {
      const option = filterValue as {name?: unknown; value?: unknown};
      if (typeof option.name === 'string' && typeof option.value === 'string') {
        return parsed as ProductFilter;
      }
    }

    if (key === 'price') {
      const price = filterValue as {min?: unknown; max?: unknown};
      const validBound = (bound: unknown) =>
        bound === undefined ||
        (typeof bound === 'number' && Number.isFinite(bound) && bound >= 0);
      if (
        validBound(price.min) &&
        validBound(price.max) &&
        (price.min !== undefined || price.max !== undefined)
      ) {
        return parsed as ProductFilter;
      }
    }

    if (key === 'category') {
      const category = filterValue as {id?: unknown};
      if (typeof category.id === 'string') return parsed as ProductFilter;
    }

    if (key === 'productMetafield' || key === 'variantMetafield') {
      const metafield = filterValue as {
        namespace?: unknown;
        key?: unknown;
        value?: unknown;
      };
      if (
        typeof metafield.namespace === 'string' &&
        typeof metafield.key === 'string' &&
        typeof metafield.value === 'string'
      ) {
        return parsed as ProductFilter;
      }
    }

    if (key === 'taxonomyMetafield') {
      const metafield = filterValue as {
        namespace?: unknown;
        key?: unknown;
        value?: unknown;
      };
      if (
        typeof metafield.namespace === 'string' &&
        typeof metafield.key === 'string' &&
        typeof metafield.value === 'string'
      ) {
        return parsed as ProductFilter;
      }
    }
  } catch {
    return;
  }
}

function filtersMatch(first: ProductFilter, second: ProductFilter) {
  return stableStringify(first) === stableStringify(second);
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

const COLLECTION_SORT_OPTIONS: Array<{
  label: string;
  value: string;
  key: ProductCollectionSortKeys;
  reverse: boolean;
}> = [
  {label: 'Featured', value: 'collection-default', key: 'COLLECTION_DEFAULT', reverse: false},
  {label: 'Best selling', value: 'best-selling', key: 'BEST_SELLING', reverse: false},
  {label: 'Price: low to high', value: 'price-ascending', key: 'PRICE', reverse: false},
  {label: 'Price: high to low', value: 'price-descending', key: 'PRICE', reverse: true},
  {label: 'Alphabetically: A to Z', value: 'title-ascending', key: 'TITLE', reverse: false},
  {label: 'Alphabetically: Z to A', value: 'title-descending', key: 'TITLE', reverse: true},
  {label: 'Date: old to new', value: 'created-ascending', key: 'CREATED', reverse: false},
  {label: 'Date: new to old', value: 'created-descending', key: 'CREATED', reverse: true},
];

function getCollectionSort(searchParams: URLSearchParams) {
  const value = searchParams.get('sort_by');
  return (
    COLLECTION_SORT_OPTIONS.find((option) => option.value === value) ??
    COLLECTION_SORT_OPTIONS[0]
  );
}

function getTypePageUrl(action: string, search: string, page: number) {
  const params = new URLSearchParams(search);
  params.delete('after');
  params.delete('before');
  params.delete('direction');
  params.delete('cursor');
  if (page <= 1) params.delete('type_page');
  else params.set('type_page', String(page));
  const query = params.toString();
  return query ? `${action}?${query}` : action;
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context, params, request}: Route.LoaderArgs) {
  const handle = params.handle ?? '';
  const url = new URL(request.url);
  const groups = categoryGroupsFor(handle);
  // Category tiles only on the unfiltered first page: while a shopper is
  // filtering or paging, the products come first.
  const isBasePage =
    getCollectionFilters(url.searchParams).length === 0 &&
    !url.searchParams.has('cursor') &&
    parsePage(url.searchParams.get('page')) === 1;
  return {
    categoryTiles:
      groups.length && isBasePage
        ? loadCategoryTiles(context.storefront, groups).catch(
            (error: unknown) => {
              console.error(error);
              return [] as CategoryTileGroup[];
            },
          )
        : null,
  };
}

async function loadCategoryTiles(
  storefront: Route.LoaderArgs['context']['storefront'],
  groups: ReturnType<typeof categoryGroupsFor>,
): Promise<CategoryTileGroup[]> {
  const {collections} = await storefront.query(CATEGORY_TILES_QUERY, {
    cache: storefront.CacheLong(),
  });
  const byHandle = new Map(collections.nodes.map((node) => [node.handle, node]));
  return groups
    .map((group) => ({
      heading: group.heading,
      to: group.to,
      tiles: group.links.flatMap((link) => {
        const node = byHandle.get(link.collection);
        const product = node?.products.nodes[0];
        // Same rule as the menu: hide categories with no products yet.
        if (!node || !product) return [];
        return [
          {
            label: link.label,
            to: link.to,
            image: node.image ?? product.featuredImage ?? null,
          },
        ];
      }),
    }))
    .filter((group) => group.tiles.length > 0);
}

const CATEGORY_TILES_QUERY = `#graphql
  query CategoryTiles($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    collections(first: 250) {
      nodes {
        handle
        image {
          url
          altText
          width
          height
        }
        products(first: 1, sortKey: BEST_SELLING) {
          nodes {
            featuredImage {
              url
              altText
              width
              height
            }
          }
        }
      }
    }
  }
` as const;

export default function Collection() {
  const {
    collection,
    filterSizingData,
    typeFilteredPagination,
    totalPages,
    currentPage,
    activeFilters,
    sortBy,
    preservedParams,
    categoryTiles,
  } =
    useLoaderData<typeof loader>();
  const location = useLocation();
  const navigation = useNavigation();
  const isLoading =
    navigation.state !== 'idle' &&
    navigation.location?.pathname === location.pathname;
  const collectionPath = `/collections/${collection.handle}`;
  const previousTypePageUrl = getTypePageUrl(
    collectionPath,
    location.search,
    (typeFilteredPagination?.page ?? 1) - 1,
  );
  const nextTypePageUrl = getTypePageUrl(
    collectionPath,
    location.search,
    (typeFilteredPagination?.page ?? 1) + 1,
  );

  return (
    <div className="collection">
      <div className="collection-header">
        <h1>{collection.title}</h1>
        {collection.description && (
          <p className="collection-description">{collection.description}</p>
        )}
      </div>
      {categoryTiles && (
        <Suspense fallback={<CategoryTilesLoading />}>
          <Await resolve={categoryTiles}>
            {(groups) => <CategoryTiles groups={groups} />}
          </Await>
        </Suspense>
      )}
      <div className="collection-browse">
        <Suspense fallback={<CollectionFiltersLoading />}>
          <Await resolve={filterSizingData}>
            {({productTypes, productTypesWithSizeOption}) => (
              <CollectionFilters
                action={collectionPath}
                collectionTitle={collection.title}
                filters={collection.products.filters}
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
            action={collectionPath}
            collectionTitle={collection.title}
            filters={collection.products.filters}
            activeFilters={activeFilters}
          />
          {isLoading ? (
            <p className="collection-loading" role="status" aria-live="polite">
              Updating products…
            </p>
          ) : null}
          {(typeFilteredPagination?.nodes ?? collection.products.nodes).length === 0 ? (
            <div className="collection-empty-state" role="status">
              <h2>No pieces match these filters</h2>
              <p>Try removing a filter or widening your price range.</p>
              {activeFilters.length > 0 ? (
                <Link to={getClearFiltersUrl(collectionPath, location.search)}>
                  Clear all filters
                </Link>
              ) : null}
            </div>
          ) : typeFilteredPagination ? (
            <>
              <ul className="products-grid">
                {typeFilteredPagination.nodes.map((product, index) => (
                  <li key={product.id}>
                    <ProductItem
                      product={product}
                      loading={index < 8 ? 'eager' : undefined}
                    />
                  </li>
                ))}
              </ul>
              <CollectionPagination
                hasPreviousPage={typeFilteredPagination.hasPreviousPage}
                hasNextPage={typeFilteredPagination.hasNextPage}
                previousPageUrl={previousTypePageUrl}
                nextPageUrl={nextTypePageUrl}
                currentPage={typeFilteredPagination.page}
                totalPages={typeFilteredPagination.totalPages}
                className="collection-pagination--bottom"
              />
            </>
          ) : (
            <PaginatedResourceSection<ProductItemFragment>
              connection={collection.products}
              resourcesClassName="products-grid"
              showNavigation={false}
              footerControls={({hasPreviousPage, hasNextPage, previousPageUrl, nextPageUrl}) => (
                <Suspense
                  fallback={
                    <CollectionPagination
                      hasPreviousPage={hasPreviousPage}
                      hasNextPage={hasNextPage}
                      previousPageUrl={withPage(previousPageUrl, currentPage - 1)}
                      nextPageUrl={withPage(nextPageUrl, currentPage + 1)}
                      currentPage={currentPage}
                      className="collection-pagination--bottom"
                    />
                  }
                >
                  <Await resolve={totalPages}>
                    {(pages) => (
                      <CollectionPagination
                        hasPreviousPage={hasPreviousPage}
                        hasNextPage={hasNextPage}
                        previousPageUrl={withPage(previousPageUrl, currentPage - 1)}
                        nextPageUrl={withPage(nextPageUrl, currentPage + 1)}
                        currentPage={currentPage}
                        totalPages={pages ?? undefined}
                        className="collection-pagination--bottom"
                      />
                    )}
                  </Await>
                </Suspense>
              )}
            >
              {({node: product, index}) => (
                <ProductItem
                  key={product.id}
                  product={product}
                  loading={index < 8 ? 'eager' : undefined}
                />
              )}
            </PaginatedResourceSection>
          )}
        </section>
      </div>
      <Analytics.CollectionView
        data={{
          collection: {
            id: collection.id,
            handle: collection.handle,
          },
        }}
      />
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

const COLLECTION_PRODUCT_ITEM_FRAGMENT = `#graphql
  fragment MoneyProductItem on MoneyV2 {
    amount
    currencyCode
  }
  fragment ProductItem on Product {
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
        ...MoneyProductItem
      }
      maxVariantPrice {
        ...MoneyProductItem
      }
    }
  }
  ${PRODUCT_LABELS_FRAGMENT}
` as const;

const COLLECTION_TYPE_PRODUCTS_QUERY = `#graphql
  ${COLLECTION_PRODUCT_ITEM_FRAGMENT}
  query CollectionTypeProducts(
    $handle: String!
    $first: Int!
    $after: String
    $filters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(
        first: $first
        after: $after
        filters: $filters
        sortKey: $sortKey
        reverse: $reverse
      ) {
        edges {
          node {
            ...ProductItem
            productType
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
` as const;

const COLLECTION_PRODUCT_COUNT_QUERY = `#graphql
  query CollectionProductCount(
    $handle: String!
    $first: Int!
    $after: String
    $filters: [ProductFilter!]
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: $first, after: $after, filters: $filters) {
        nodes {
          id
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
` as const;

const COLLECTION_PRODUCT_TYPES_QUERY = `#graphql
  query CollectionProductTypes(
    $handle: String!
    $first: Int!
    $after: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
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
  }
` as const;

// NOTE: https://shopify.dev/docs/api/storefront/2022-04/objects/collection
const COLLECTION_QUERY = `#graphql
  ${COLLECTION_PRODUCT_ITEM_FRAGMENT}
  query Collection(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
    $filters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      seo {
        title
        description
      }
      image {
        url
        altText
      }
      products(
        first: $first,
        last: $last,
        before: $startCursor,
        after: $endCursor,
        filters: $filters,
        sortKey: $sortKey,
        reverse: $reverse
      ) {
        filters {
          id
          label
          type
          values {
            id
            label
            count
            input
          }
        }
        nodes {
          ...ProductItem
        }
        pageInfo {
          hasPreviousPage
          hasNextPage
          endCursor
          startCursor
        }
      }
    }
  }
` as const;
