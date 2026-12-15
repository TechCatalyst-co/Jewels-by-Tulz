import {Link} from 'react-router';

type PaginationLinkProps = {
  children: React.ReactNode;
  disabled?: boolean;
  to: string;
  'aria-label'?: string;
  className?: string;
};

function PaginationLink({
  children,
  disabled = false,
  to,
  'aria-label': ariaLabel,
  className,
}: PaginationLinkProps) {
  const base = [
    'pagination-button',
    disabled ? 'pagination-button--disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        aria-label={ariaLabel}
        className={base}
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      to={to}
      preventScrollReset
      aria-label={ariaLabel}
      className={base}
    >
      {children}
    </Link>
  );
}

type CollectionPaginationProps = {
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  previousPageUrl: string;
  nextPageUrl: string;
  currentPage?: number;
  totalPages?: number;
  className?: string;
};

export function CollectionPagination({
  hasPreviousPage,
  hasNextPage,
  previousPageUrl,
  nextPageUrl,
  currentPage,
  totalPages,
  className,
}: CollectionPaginationProps) {
  if (!hasPreviousPage && !hasNextPage) {
    return null;
  }

  return (
    <nav
      className={['collection-pagination', className].filter(Boolean).join(' ').trim()}
      aria-label="Pagination"
    >
      <ul className="pagination-list">
        <li className="pagination-prev">
          <PaginationLink
            disabled={!hasPreviousPage}
            to={previousPageUrl}
            aria-label="Previous page"
          >
            <span aria-hidden="true">&lt;</span> Previous
          </PaginationLink>
        </li>

        {currentPage ? (
          <li className="pagination-status" aria-current="page">
            Page {totalPages ? Math.min(currentPage, totalPages) : currentPage}
            {totalPages ? ` of ${totalPages}` : null}
          </li>
        ) : null}

        <li className="pagination-next">
          <PaginationLink
            disabled={!hasNextPage}
            to={nextPageUrl}
            aria-label="Next page"
          >
            Next <span aria-hidden="true">&gt;</span>
          </PaginationLink>
        </li>
      </ul>
    </nav>
  );
}
