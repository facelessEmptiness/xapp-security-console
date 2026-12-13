import { formatDateTime } from '../../../shared/lib';
import type { XApp } from '../../../shared/types';
import { XAppStatusBadge } from './XAppStatusBadge';

interface Props {
  xapps: XApp[];
  onOpen: (id: string) => void;
}

export function XAppTable({ xapps, onOpen }: Props) {
  return (
    <div className="table-wrap">
      <table className="table table-clickable">
        <thead>
          <tr>
            <th>Name</th>
            <th>Vendor</th>
            <th>Version</th>
            <th>Status</th>
            <th>Permissions</th>
            <th>Last auth</th>
          </tr>
        </thead>
        <tbody>
          {xapps.map((x) => (
            <tr
              key={x.id}
              tabIndex={0}
              onClick={() => onOpen(x.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onOpen(x.id);
              }}
            >
              <td>
                <strong>{x.name}</strong>
                <div className="muted small">{x.id}</div>
              </td>
              <td>{x.vendor}</td>
              <td>{x.version}</td>
              <td>
                <XAppStatusBadge status={x.status} />
              </td>
              <td>{x.permissions.length}</td>
              <td>{formatDateTime(x.lastAuthAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
