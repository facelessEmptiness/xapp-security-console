import { useCallback } from 'react';
import { useAppDispatch, useAppSelector, useDebounce } from '../../../shared/hooks';
import type { XApp } from '../../../shared/types';
import {
  filtersReset,
  searchChanged,
  selectXAppFilters,
  statusFilterChanged,
  type XAppStatusFilter,
} from '../model/xappsSlice';

/**
 * Filter state for the xApp list. `status` is sent to the server,
 * `search` is applied on the client after a debounce.
 */
export function useXAppFilters() {
  const dispatch = useAppDispatch();
  const { status, search } = useAppSelector(selectXAppFilters);
  const debouncedSearch = useDebounce(search, 250);

  const setStatus = useCallback(
    (value: XAppStatusFilter) => dispatch(statusFilterChanged(value)),
    [dispatch],
  );
  const setSearch = useCallback((value: string) => dispatch(searchChanged(value)), [dispatch]);
  const reset = useCallback(() => dispatch(filtersReset()), [dispatch]);

  const applySearch = useCallback(
    (list: XApp[]) => {
      const q = debouncedSearch.trim().toLowerCase();
      if (!q) return list;
      return list.filter((x) =>
        [x.name, x.vendor, x.id].some((field) => field.toLowerCase().includes(q)),
      );
    },
    [debouncedSearch],
  );

  return {
    status,
    search,
    /** Argument for getXApps: undefined means "all statuses" */
    serverStatus: status === 'all' ? undefined : status,
    isFiltered: status !== 'all' || search.trim() !== '',
    setStatus,
    setSearch,
    reset,
    applySearch,
  };
}
