import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  /** Dropdown body: list, spinner, error or empty state */
  children: ReactNode;
  footer?: ReactNode;
}

export function NotificationBell({
  unreadCount,
  isOpen,
  onToggle,
  onClose,
  children,
  footer,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click and on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications';

  return (
    <div className="bell" ref={rootRef}>
      <button
        type="button"
        className="btn btn-ghost bell-button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={label}
        onClick={onToggle}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>
      {isOpen && (
        <div className="bell-dropdown" role="dialog" aria-label="Notifications">
          <header className="bell-dropdown-header">
            <strong>Notifications</strong>
            {unreadCount > 0 && <span className="muted small">{unreadCount} unread</span>}
          </header>
          <div className="bell-dropdown-body">{children}</div>
          {footer && <footer className="bell-dropdown-footer">{footer}</footer>}
        </div>
      )}
    </div>
  );
}
