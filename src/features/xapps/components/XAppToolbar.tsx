import { capitalize } from '../../../shared/lib';
import { XAPP_STATUSES } from '../../../shared/types';
import { Button } from '../../../shared/ui';
import type { XAppStatusFilter } from '../model/xappsSlice';

interface Props {
  status: XAppStatusFilter;
  search: string;
  canReset: boolean;
  onStatusChange: (status: XAppStatusFilter) => void;
  onSearchChange: (search: string) => void;
  onReset: () => void;
}

export function XAppToolbar({
  status,
  search,
  canReset,
  onStatusChange,
  onSearchChange,
  onReset,
}: Props) {
  return (
    <div className="toolbar">
      <input
        className="input toolbar-search"
        type="search"
        placeholder="Search by name, vendor or ID…"
        aria-label="Search xApps"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select
        className="select"
        aria-label="Filter by status"
        value={status}
        onChange={(e) => onStatusChange(e.target.value as XAppStatusFilter)}
      >
        <option value="all">All statuses</option>
        {XAPP_STATUSES.map((s) => (
          <option key={s} value={s}>
            {capitalize(s)}
          </option>
        ))}
      </select>
      {canReset && (
        <Button variant="ghost" onClick={onReset}>
          Reset
        </Button>
      )}
    </div>
  );
}
