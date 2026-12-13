import { capitalize } from '../../../shared/lib';
import type { XAppStatus } from '../../../shared/types';

export function XAppStatusBadge({ status }: { status: XAppStatus }) {
  return <span className={`badge badge-${status}`}>{capitalize(status)}</span>;
}
