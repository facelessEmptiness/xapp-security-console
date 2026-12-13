import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

export const formatNumber = (n: number) => new Intl.NumberFormat('en-US').format(n);

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** auth_failure -> Auth failure */
export const humanize = (s: string) => capitalize(s.replace(/[_-]/g, ' '));

/** Turns an RTK Query error into a sentence a user can read */
export function getErrorMessage(error: FetchBaseQueryError | SerializedError | undefined): string {
  if (!error) return 'Unknown error';
  if ('status' in error) {
    if (error.status === 'FETCH_ERROR') return 'Network error: the server cannot be reached.';
    const data = error.data as { message?: string } | undefined;
    if (data?.message) return `${data.message} (HTTP ${error.status})`;
    return `Request failed with status ${error.status}.`;
  }
  return error.message ?? 'Unknown error';
}
