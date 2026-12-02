/**
 * The page buttons to show: every page when there are few, else the first, the last and the
 * current one with its neighbours, with `null` where pages are skipped («…»).
 */
export function pageList(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  let from = Math.max(2, Math.min(page - 1, pages - 4));
  let to = Math.min(pages - 1, Math.max(page + 1, 5));
  // a «…» standing in for a single page is silly: show that page instead
  if (from === 3) from = 2;
  if (to === pages - 2) to = pages - 1;
  const middle = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return [1, ...(from > 2 ? [null] : []), ...middle, ...(to < pages - 1 ? [null] : []), pages];
}
