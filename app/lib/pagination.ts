// 24 divides evenly into 2, 3 and 4 columns, so every full page ends on a
// complete row at any grid width.
export const PAGE_SIZE = 24;

/** Read a 1-based page number from a search param, falling back to 1. */
export function parsePage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/** Set (or clear, for page 1) the `page` param on a pagination URL. */
export function withPage(url: string, page: number) {
  const [path, query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  if (page <= 1) params.delete('page');
  else params.set('page', String(page));
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}
