import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/lib';
import type { Severity } from '../../../shared/types';
import { EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import { NotificationBell } from '../components/NotificationBell';
import { NotificationList } from '../components/NotificationList';
import { useNotifications } from '../hooks/useNotifications';

interface Props {
  /** Severities to show; supplied by the app layer from the settings feature */
  severities: readonly Severity[];
}

export function NotificationBellContainer({ severities }: Props) {
  const n = useNotifications(severities);

  let body;
  if (n.disabled) body = <EmptyState message="All severities are muted in Settings." />;
  else if (n.isError && !n.notifications)
    body = (
      <ErrorState
        title="Could not load notifications"
        message={getErrorMessage(n.error)}
        onRetry={n.refetch}
      />
    );
  else if (!n.notifications) body = <Spinner label="Loading notifications…" />;
  else if (n.notifications.length === 0) body = <EmptyState message="No notifications." />;
  else
    body = (
      <NotificationList
        notifications={n.notifications}
        pendingId={n.pendingId}
        onMarkRead={(id) => void n.markAsRead(id)}
      />
    );

  return (
    <NotificationBell
      unreadCount={n.unreadCount}
      isOpen={n.isOpen}
      onToggle={n.toggle}
      onClose={n.close}
      footer={
        <>
          {n.markError && <p className="form-error small">{getErrorMessage(n.markError)}</p>}
          <Link to="/settings" className="small" onClick={n.close}>
            Notification settings
          </Link>
        </>
      }
    >
      {body}
    </NotificationBell>
  );
}
