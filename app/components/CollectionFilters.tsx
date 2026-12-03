import {SlidersHorizontal, X} from 'lucide-react';
import {Form, Link, useLocation} from 'react-router';
import type {ProductFilter} from '@shopify/hydrogen/storefront-api-types';
import {Aside, useAside} from '~/components/Aside';

type AvailableFilterValue = {
  id: string;
  label: string;
  count: number;
  input: unknown;
};

type AvailableFilter = {
  id: string;
  label: string;
  type: string;
  values: AvailableFilterValue[];
};

type CollectionFiltersProps = {
  action: string;
  collectionTitle: string;
  filters: AvailableFilter[];
  productTypes: string[];
  sizingValuesByProductType: Record<string, string[]>;
  activeFilters: ProductFilter[];
  sortBy: string;
  preservedParams: Array<[string, string]>;
};

const SORT_OPTIONS = [
  {label: 'Featured', value: 'collection-default'},
  {label: 'Best selling', value: 'best-selling'},
  {label: 'Price: low to high', value: 'price-ascending'},
  {label: 'Price: high to low', value: 'price-descending'},
  {label: 'Alphabetically: A to Z', value: 'title-ascending'},
  {label: 'Alphabetically: Z to A', value: 'title-descending'},
  {label: 'Date: old to new', value: 'created-ascending'},
  {label: 'Date: new to old', value: 'created-descending'},
];

function parseFilterInput(input: unknown): ProductFilter | undefined {
  try {
    const filter = (typeof input === 'string' ? JSON.parse(input) : input) as
      | ProductFilter
      | null;
    return filter && typeof filter === 'object' && !Array.isArray(filter)
      ? filter
      : undefined;
  } catch {
    return undefined;
  }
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

function filtersMatch(first: ProductFilter, second: ProductFilter) {
  return stableStringify(first) === stableStringify(second);
}

function serializeFilterInput(input: unknown) {
  const filter = parseFilterInput(input);
  return filter ? JSON.stringify(filter) : undefined;
}

function sizingOptionName(filter: AvailableFilter) {
  return filter.values
    .map((value) => parseFilterInput(value.input)?.variantOption?.name)
    .find((name): name is string => Boolean(name && name.toLowerCase() === 'size'));
}

function isProductTypeFilter(filter: AvailableFilter) {
  return (
    filter.values.some((value) => Boolean(parseFilterInput(value.input)?.productType)) ||
    /product[_ .-]?type|\.type$/i.test(filter.id)
  );
}

function collectionSizingType(collectionTitle: string) {
  const hasRing = /\bring(s)?\b/i.test(collectionTitle);
  const hasLengthProduct = /\b(chain|necklace)(s)?\b/i.test(collectionTitle);
  if (hasRing === hasLengthProduct) return undefined;
  if (hasRing) return 'ring';
  return /\bchain(s)?\b/i.test(collectionTitle) ? 'chain' : 'necklace';
}

function sizingLabel(
  productType: string | undefined,
  optionName: string,
  collectionTitle?: string,
) {
  const type = productType ?? (collectionTitle ? collectionSizingType(collectionTitle) : undefined);
  if (/ring/i.test(type ?? '')) return 'Ring size';
  if (/chain|necklace/i.test(type ?? '')) return 'Length';
  return optionName;
}

function productTypeLabel(
  filters: AvailableFilter[],
  activeFilters: ProductFilter[],
) {
  const activeTypes = activeFilters
    .map((filter) => filter.productType)
    .filter((type): type is string => Boolean(type));
  if (activeTypes.length > 1) return undefined;

  const activeType = activeTypes[0];
  if (activeType) {
    const typeFilter = filters.find(isProductTypeFilter);
    const match = typeFilter?.values.find(
      (value) => parseFilterInput(value.input)?.productType === activeType,
    );
    return match?.label ?? activeType;
  }

  const typeFilter = filters.find(isProductTypeFilter);
  return typeFilter?.values.length === 1 ? typeFilter.values[0].label : undefined;
}

function isUsefulFilter(filter: AvailableFilter) {
  if (filter.type === 'PRICE_RANGE') return true;
  if (filter.type !== 'LIST' && filter.type !== 'BOOLEAN') return false;
  return !isProductTypeFilter(filter) || filter.values.length > 1;
}

function clearCursors(params: URLSearchParams) {
  params.delete('after');
  params.delete('before');
  params.delete('direction');
  params.delete('cursor');
}

function buildUrl(action: string, params: URLSearchParams) {
  const query = params.toString();
  return query ? `${action}?${query}` : action;
}

export function getClearFiltersUrl(action: string, search: string) {
  const params = new URLSearchParams(search);
  for (const key of Array.from(params.keys())) {
    if (key === 'filter' || key.startsWith('filter.')) params.delete(key);
  }
  clearCursors(params);
  return buildUrl(action, params);
}

function getFilterRemovalUrl(
  action: string,
  search: string,
  activeFilter: ProductFilter,
) {
  const params = new URLSearchParams(search);
  if (activeFilter.price) {
    params.delete('filter.v.price.gte');
    params.delete('filter.v.price.lte');
  } else {
    const remaining = params
      .getAll('filter')
      .map((value) => ({value, filter: parseFilterInput(value)}))
      .filter(({filter}) => !filter || !filtersMatch(filter, activeFilter));
    params.delete('filter');
    for (const {value} of remaining) params.append('filter', value);

    if (activeFilter.variantOption) {
      const optionName = activeFilter.variantOption.name
        .toLowerCase()
        .replace(/\s+/g, '-');
      params.delete(`filter.v.option.${optionName}`);
    }
  }
  clearCursors(params);
  return buildUrl(action, params);
}

function filterLabel(
  activeFilter: ProductFilter,
  filters: AvailableFilter[],
  activeFilters: ProductFilter[],
  collectionTitle: string,
): string {
  if (activeFilter.price) {
    const {min, max} = activeFilter.price;
    if (min != null && max != null) return `Price: ${min}–${max}`;
    if (min != null) return `Price: from ${min}`;
    if (max != null) return `Price: up to ${max}`;
    return 'Price';
  }
  if (activeFilter.productType) {
    const typeFacet = filters.find(isProductTypeFilter);
    const match = typeFacet?.values.find(
      (value) =>
        parseFilterInput(value.input)?.productType === activeFilter.productType,
    );
    return `${typeFacet?.label ?? 'Product type'}: ${match?.label ?? activeFilter.productType}`;
  }

  const match = filters
    .flatMap((filter) => filter.values.map((value) => ({filter, value})))
    .find(({value}) => {
      const parsed = parseFilterInput(value.input);
      return parsed && filtersMatch(parsed, activeFilter);
    });
  if (match) {
    const type = productTypeLabel(filters, activeFilters);
    const optionName = activeFilter.variantOption?.name;
    const sizingType = type ?? collectionSizingType(collectionTitle);
    if (sizingType && optionName && optionName.toLowerCase() === 'size') {
      return `${sizingLabel(type, optionName, collectionTitle)}: ${match.value.label}`;
    }
    return `${match.filter.label}: ${match.value.label}`;
  }
  if (activeFilter.variantOption) {
    const type = productTypeLabel(filters, activeFilters);
    const sizingType = type ?? collectionSizingType(collectionTitle);
    if (
      activeFilter.variantOption.name.toLowerCase() === 'size' &&
      sizingType
    ) {
      return `${sizingLabel(type, activeFilter.variantOption.name, collectionTitle)}: ${activeFilter.variantOption.value}`;
    }
    return `${activeFilter.variantOption.name}: ${activeFilter.variantOption.value}`;
  }
  if (activeFilter.available != null) {
    return activeFilter.available ? 'Availability: In stock' : 'Availability: Out of stock';
  }
  return 'Selected filter';
}

function sizeNumber(label: string) {
  const normalized = label
    .replace(/½/g, '.5')
    .replace(/¼/g, '.25')
    .replace(/¾/g, '.75')
    .match(/\d+(?:\.\d+)?/);
  return normalized ? Number(normalized[0]) : Number.NaN;
}

function sortedValues(filter: AvailableFilter) {
  if (!sizingOptionName(filter)) return filter.values;
  return [...filter.values].sort((first, second) => {
    const firstSize = sizeNumber(first.label);
    const secondSize = sizeNumber(second.label);
    if (Number.isFinite(firstSize) && Number.isFinite(secondSize)) {
      return firstSize - secondSize;
    }
    if (Number.isFinite(firstSize)) return -1;
    if (Number.isFinite(secondSize)) return 1;
    return first.label.localeCompare(second.label, undefined, {numeric: true});
  });
}

function FilterForm({
  action,
  collectionTitle,
  filters,
  productTypes,
  sizingValuesByProductType,
  activeFilters,
  sortBy,
  preservedParams,
  onSubmit,
  idPrefix,
}: CollectionFiltersProps & {
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  idPrefix: string;
}) {
  const activePrice = activeFilters.find((filter) => filter.price)?.price;
  const activeType = productTypeLabel(filters, activeFilters);
  const activeTypeFilter = activeFilters.find((filter) => filter.productType);
  const sizingType = activeType ?? collectionSizingType(collectionTitle);
  const activeProductType = activeFilters.find((filter) => filter.productType)?.productType;
  const sizingProductType =
    activeProductType ??
    (Object.keys(sizingValuesByProductType).length === 1
      ? Object.keys(sizingValuesByProductType)[0]
      : Object.keys(sizingValuesByProductType).find((productType) => {
          const collectionType = collectionSizingType(collectionTitle);
          const typePattern =
            collectionType === 'ring' ? /ring/i : /chain|necklace/i;
          return collectionType && typePattern.test(productType);
        }));
  const availableSizes = sizingProductType
    ? sizingValuesByProductType[sizingProductType]
    : undefined;
  const returnedProductTypeFacet = filters.find(isProductTypeFilter);
  const productTypeFacet: AvailableFilter | undefined = returnedProductTypeFacet ??
    (productTypes.length > 1
      ? {
          id: 'filter.p.type',
          label: 'Product type',
          type: 'LIST',
          values: productTypes.map((productType) => ({
            id: `filter.p.type.${productType}`,
            label: productType,
            count: 1,
            input: JSON.stringify({productType}),
          })),
        }
      : undefined);
  const requiresProductType =
    (productTypeFacet?.values.length ?? 0) > 1 && !activeType;
  const availableFilters = productTypeFacet && !returnedProductTypeFacet
    ? [productTypeFacet, ...filters]
    : filters;
  const visibleFilters = [...availableFilters]
    .sort((first, second) => Number(isProductTypeFilter(second)) - Number(isProductTypeFilter(first)))
    .filter(
    (filter) =>
      isUsefulFilter(filter) && !(requiresProductType && sizingOptionName(filter)),
    );
  const representedFilters = visibleFilters.flatMap((filter) =>
    filter.values
      .map((value) => parseFilterInput(value.input))
      .filter((value): value is ProductFilter => Boolean(value)),
  );
  const hasPriceControl = visibleFilters.some((filter) => filter.type === 'PRICE_RANGE');
  const unrepresentedFilters = activeFilters.filter((active) =>
    active.price
      ? !hasPriceControl
      : active.variantOption?.name.toLowerCase() === 'size' &&
          filters.some(sizingOptionName)
        ? false
        : !representedFilters.some((represented) => filtersMatch(active, represented)),
  );

  return (
    <Form
      key={`${stableStringify(activeFilters)}:${sortBy}`}
      action={action}
      method="get"
      onSubmit={onSubmit}
    >
      <h2>Filter and sort</h2>
      {preservedParams.map(([key, value]) => (
        <input key={`${key}:${value}`} type="hidden" name={key} value={value} />
      ))}
      {unrepresentedFilters.map((filter) => (
        <input
          key={stableStringify(filter)}
          type="hidden"
          name="filter"
          value={JSON.stringify(filter)}
          data-active-size-filter={
            filter.variantOption?.name.toLowerCase() === 'size' || undefined
          }
        />
      ))}
      {visibleFilters.map((filter) => {
        const typeFacet = isProductTypeFilter(filter);
        const optionName = sizingOptionName(filter);
        if (typeFacet) {
          return (
            <fieldset className="collection-filter-group" key={filter.id}>
              <legend>{filter.label}</legend>
              <select
                className="collection-type-select"
                name="filter"
                defaultValue={
                  activeTypeFilter ? JSON.stringify(activeTypeFilter) : ''
                }
                aria-label={filter.label}
                onChange={(event) => {
                  const form = event.currentTarget.form;
                  form
                    ?.querySelectorAll<HTMLInputElement>('[data-sizing-filter]')
                    .forEach((input) => {
                      input.checked = false;
                    });
                  form
                    ?.querySelectorAll<HTMLInputElement>('[data-active-size-filter]')
                    .forEach((input) => input.remove());
                  form?.requestSubmit();
                }}
              >
                <option value="">All types</option>
                {filter.values.map((value) => {
                  const filterInput = parseFilterInput(value.input);
                  const serialized = serializeFilterInput(value.input);
                  if (!filterInput?.productType || !serialized) return null;
                  if (value.count === 0 && !filtersMatch(activeTypeFilter ?? {}, filterInput)) {
                    return null;
                  }
                  return (
                    <option key={value.id} value={serialized}>
                      {value.label}
                    </option>
                  );
                })}
              </select>
            </fieldset>
          );
        }

        return (
          <fieldset className="collection-filter-group" key={filter.id}>
            <legend>
              {sizingType && optionName
                ? sizingLabel(activeType, optionName, collectionTitle)
                : filter.label}
            </legend>
            {optionName ? (
              <div className="collection-filter-values">
                {sortedValues(filter).map((value) => {
                  const filterInput = parseFilterInput(value.input);
                  const serialized = serializeFilterInput(value.input);
                  if (!filterInput || !serialized) return null;

                  const checked = activeFilters.some((active) =>
                    filtersMatch(active, filterInput),
                  );
                  const sizeValue = filterInput.variantOption?.value;
                  if (
                    filterInput.variantOption?.name.toLowerCase() === 'size' &&
                    availableSizes &&
                    sizeValue &&
                    !availableSizes.includes(sizeValue) &&
                    !checked
                  ) {
                    return null;
                  }
                  if (value.count === 0 && !checked) return null;

                  const inputId = `${idPrefix}-${filter.id}-${value.id}`;
                  const isProductTypeValue = Boolean(filterInput.productType);
                  const isSizingValue = Boolean(filterInput.variantOption?.name.toLowerCase() === 'size');
                  return (
                    <label key={value.id} className="collection-filter-checkbox" htmlFor={inputId}>
                      <input
                        id={inputId}
                        type="checkbox"
                        name="filter"
                        value={serialized}
                        defaultChecked={checked}
                        data-product-type-filter={isProductTypeValue || undefined}
                        data-sizing-filter={isSizingValue || undefined}
                        onChange={(event) => {
                          if (isProductTypeValue) {
                            const form = event.currentTarget.form;
                            form
                              ?.querySelectorAll<HTMLInputElement>('[data-product-type-filter]')
                              .forEach((input) => {
                                if (input !== event.currentTarget) input.checked = false;
                              });
                            form
                              ?.querySelectorAll<HTMLInputElement>('[data-sizing-filter]')
                              .forEach((input) => {
                                input.checked = false;
                              });
                          }
                          event.currentTarget.form?.requestSubmit();
                        }}
                      />
                      <span>{value.label}</span>
                    </label>
                  );
                })}
              </div>
          ) : filter.type === 'PRICE_RANGE' ? (
            <div className="collection-price-fields">
              <label>
                Minimum price
                <input
                  type="number"
                  name="filter.v.price.gte"
                  min="0"
                  step="any"
                  defaultValue={activePrice?.min ?? ''}
                  aria-label="Minimum price"
                />
              </label>
              <label>
                Maximum price
                <input
                  type="number"
                  name="filter.v.price.lte"
                  min="0"
                  step="any"
                  defaultValue={activePrice?.max ?? ''}
                  aria-label="Maximum price"
                />
              </label>
            </div>
          ) : (
            <div className="collection-filter-values">
              {filter.values.map((value) => {
                const filterInput = parseFilterInput(value.input);
                const serialized = serializeFilterInput(value.input);
                if (!filterInput || !serialized) return null;

                const checked = activeFilters.some((active) =>
                  filtersMatch(active, filterInput),
                );
                const sizeValue = filterInput.variantOption?.value;
                if (
                  filterInput.variantOption?.name.toLowerCase() === 'size' &&
                  availableSizes &&
                  sizeValue &&
                  !availableSizes.includes(sizeValue) &&
                  !checked
                ) {
                  return null;
                }
                if (value.count === 0 && !checked) return null;

                const inputId = `${idPrefix}-${filter.id}-${value.id}`;
                const isProductTypeValue = Boolean(filterInput.productType);
                const isSizingValue = Boolean(filterInput.variantOption?.name.toLowerCase() === 'size');
                return (
                  <label key={value.id} className="collection-filter-checkbox" htmlFor={inputId}>
                    <input
                      id={inputId}
                      type="checkbox"
                      name="filter"
                      value={serialized}
                      defaultChecked={checked}
                      data-product-type-filter={isProductTypeValue || undefined}
                      data-sizing-filter={isSizingValue || undefined}
                      onChange={(event) => {
                        if (isProductTypeValue) {
                          const form = event.currentTarget.form;
                          form
                            ?.querySelectorAll<HTMLInputElement>('[data-product-type-filter]')
                            .forEach((input) => {
                              if (input !== event.currentTarget) input.checked = false;
                            });
                          form
                            ?.querySelectorAll<HTMLInputElement>('[data-sizing-filter]')
                            .forEach((input) => {
                              input.checked = false;
                            });
                        }
                        event.currentTarget.form?.requestSubmit();
                      }}
                    />
                    <span>{value.label}</span>
                  </label>
                );
              })}
            </div>
          )}
          {/availability/i.test(filter.id) &&
          activeFilters.some((active) => active.variantOption) ? (
            <p className="collection-filter-note">
              Availability is product-level. Confirm the selected variant is in stock on its product page.
            </p>
          ) : null}
        </fieldset>
        );
      })}

      <label className="collection-sort-control">
        Sort by
        <select
          name="sort_by"
          defaultValue={sortBy}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <button className="collection-filter-submit" type="submit">
        Apply filters
      </button>
    </Form>
  );
}

export function CollectionFilters(props: CollectionFiltersProps) {
  const {open, close, type} = useAside();
  const onDrawerSubmit: React.FormEventHandler<HTMLFormElement> = () => close();
  const openFilterDrawer = () => {
    open('filters');
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(
          '.overlay.expanded aside input:not([type="hidden"]), .overlay.expanded aside select, .overlay.expanded aside button:not(:disabled), .overlay.expanded aside a[href]',
        )
        ?.focus();
    });
  };

  return (
    <>
      <button
        className="collection-mobile-filter-trigger"
        type="button"
        onClick={openFilterDrawer}
        aria-label="Open collection filters"
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
        Filters
      </button>
      <aside className="collection-filter-panel" aria-label="Collection filters">
        <FilterForm {...props} idPrefix="desktop-filter" />
      </aside>
      {type === 'filters' ? (
        <Aside type="filters" heading="FILTERS">
          <FilterForm
            {...props}
            idPrefix="mobile-filter"
            onSubmit={onDrawerSubmit}
          />
        </Aside>
      ) : null}
    </>
  );
}

export function ActiveFilterChips({
  action,
  collectionTitle,
  filters,
  activeFilters,
}: Pick<CollectionFiltersProps, 'action' | 'collectionTitle' | 'filters' | 'activeFilters'>) {
  const location = useLocation();
  if (activeFilters.length === 0) return null;

  return (
    <div className="collection-active-filters" aria-label="Active filters">
      <ul>
        {activeFilters.map((filter) => {
          const label = filterLabel(filter, filters, activeFilters, collectionTitle);
          return (
            <li key={stableStringify(filter)}>
              <Link
                to={getFilterRemovalUrl(action, location.search, filter)}
                preventScrollReset
                aria-label={`Remove ${label} filter`}
              >
                {label}
                <X size={14} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        className="collection-clear-filters"
        to={getClearFiltersUrl(action, location.search)}
        preventScrollReset
      >
        Clear all
      </Link>
    </div>
  );
}