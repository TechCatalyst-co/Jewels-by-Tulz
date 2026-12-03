import * as React from 'react';
import {Pagination} from '@shopify/hydrogen';

type PaginationRenderData<NodesType> = {
  nodes: Array<NodesType>;
  isLoading: boolean;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  previousPageUrl: string;
  nextPageUrl: string;
};

type PaginatedResourceSectionProps<NodesType> = {
  connection: React.ComponentProps<typeof Pagination<NodesType>>['connection'];
  children: React.FunctionComponent<{node: NodesType; index: number}>;
  ariaLabel?: string;
  resourcesClassName?: string;
  showNavigation?: boolean;
  headerControls?: React.FunctionComponent<PaginationRenderData<NodesType>>;
  footerControls?: React.FunctionComponent<PaginationRenderData<NodesType>>;
};

/**
 * <PaginatedResourceSection> encapsulates cursor-based pagination behaviors throughout your application.
 *
 * It wraps Hydrogen's `<Pagination>` and renders the paginated resources. Optional `headerControls`
 * and `footerControls` render props receive Hydrogen's pagination render data for custom cursor-based controls.
 */
export function PaginatedResourceSection<NodesType>({
  connection,
  children,
  ariaLabel,
  resourcesClassName,
  showNavigation = true,
  headerControls,
  footerControls,
}: PaginatedResourceSectionProps<NodesType>) {
  return (
    <Pagination connection={connection}>
      {({
        nodes,
        isLoading,
        hasPreviousPage,
        hasNextPage,
        previousPageUrl,
        nextPageUrl,
        PreviousLink,
        NextLink,
      }) => {
        const renderData = {
          nodes,
          isLoading,
          hasPreviousPage,
          hasNextPage,
          previousPageUrl,
          nextPageUrl,
        } as PaginationRenderData<NodesType>;

        const resourcesMarkup = nodes.map((node, index) => children({node, index}));

        return (
          <div>
            {headerControls ? headerControls(renderData) : null}
            {resourcesClassName ? (
              <div
                aria-label={ariaLabel}
                className={resourcesClassName}
                role={ariaLabel ? 'region' : undefined}
              >
                {resourcesMarkup}
              </div>
            ) : (
              resourcesMarkup
            )}
            {footerControls ? footerControls(renderData) : null}
            {showNavigation && !headerControls && !footerControls && (
              <div className="pagination-default">
                {hasPreviousPage && (
                  <PreviousLink>
                    {isLoading ? 'Loading...' : <span>↑ Previous page</span>}
                  </PreviousLink>
                )}
                {hasNextPage && (
                  <NextLink>
                    {isLoading ? 'Loading...' : <span>Next page ↓</span>}
                  </NextLink>
                )}
              </div>
            )}
          </div>
        );
      }}
    </Pagination>
  );
}
