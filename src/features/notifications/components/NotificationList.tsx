import { capitalize, formatDateTime, timeAgo } from '../../../shared/lib';
import type { AppNotification } from '../../../shared/types';
import { Button } from '../../../shared/ui';

interface Props {
  notifications: AppNotification[];
  pendingId: string | null;
  onMarkRead: (id: string) => void;
}

export function NotificationList({ notifications, pendingId, onMarkRead }: Props) {
  return (
    <ul className="notification-list">
      {notifications.map((n) => (
        <li key={n.id} className={`notification-item${n.read ? '' : ' notification-unread'}`}>
          <div className="notification-meta">
            <span className={`badge badge-${n.severity}`}>{capitalize(n.severity)}</span>
            <time
              className="muted small"
              dateTime={n.createdAt}
              title={formatDateTime(n.createdAt)}
            >
              {timeAgo(n.createdAt)}
            </time>
          </div>
          <p className="notification-message">{n.message}</p>
          {!n.read && (
            <Button
              variant="ghost"
              className="btn-sm"
              disabled={pendingId === n.id}
              onClick={() => onMarkRead(n.id)}
            >
              {pendingId === n.id ? 'Marking…' : 'Mark as read'}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
