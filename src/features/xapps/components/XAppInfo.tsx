import { formatDateTime } from '../../../shared/lib';
import type { XApp } from '../../../shared/types';
import { XAppStatusBadge } from './XAppStatusBadge';

export function XAppInfo({ xapp }: { xapp: XApp }) {
  return (
    <dl className="details-list">
      <dt>ID</dt>
      <dd>
        <code>{xapp.id}</code>
      </dd>
      <dt>Vendor</dt>
      <dd>{xapp.vendor}</dd>
      <dt>Version</dt>
      <dd>{xapp.version}</dd>
      <dt>Status</dt>
      <dd>
        <XAppStatusBadge status={xapp.status} />
      </dd>
      <dt>Last auth</dt>
      <dd>{formatDateTime(xapp.lastAuthAt)}</dd>
    </dl>
  );
}
