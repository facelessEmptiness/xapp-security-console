import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/lib';
import { Card, EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import { useGetXAppsQuery } from '../api/xappsApi';
import { XAppTable } from '../components/XAppTable';
import { XAppToolbar } from '../components/XAppToolbar';
import { useXAppFilters } from '../hooks/useXAppFilters';

export default function XAppListContainer() {
  const navigate = useNavigate();
  const filters = useXAppFilters();
  // currentData is undefined while a new status filter is loading, so stale rows are not shown
  const { currentData, isFetching, isError, error, refetch } = useGetXAppsQuery(
    filters.serverStatus,
  );

  const visible = currentData ? filters.applySearch(currentData) : [];

  let body;
  if (isError)
    body = (
      <ErrorState title="Could not load xApps" message={getErrorMessage(error)} onRetry={refetch} />
    );
  else if (!currentData && isFetching) body = <Spinner label="Loading xApps…" />;
  else if (visible.length === 0)
    body = (
      <EmptyState
        message={
          filters.isFiltered ? 'No xApps match the current filters.' : 'No xApps registered.'
        }
      />
    );
  else body = <XAppTable xapps={visible} onOpen={(id) => navigate(`/xapps/${id}`)} />;

  return (
    <>
      <div className="page-header">
        <h1>xApps</h1>
        {currentData && (
          <span className="muted">
            {visible.length} of {currentData.length} shown
          </span>
        )}
      </div>
      <Card
        actions={
          <XAppToolbar
            status={filters.status}
            search={filters.search}
            canReset={filters.isFiltered}
            onStatusChange={filters.setStatus}
            onSearchChange={filters.setSearch}
            onReset={filters.reset}
          />
        }
      >
        {body}
      </Card>
    </>
  );
}
