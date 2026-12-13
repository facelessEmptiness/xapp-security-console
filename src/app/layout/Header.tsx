import { useAuth } from '../../features/auth';
import { NotificationBell } from '../../features/notifications';
import { selectNotifySeverities } from '../../features/settings';
import { useAppSelector } from '../../shared/hooks';
import { capitalize } from '../../shared/lib';
import { useTheme } from '../../shared/theme/ThemeContext';
import { Button } from '../../shared/ui';

export function Header() {
  const { user, role, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  // The app layer wires settings → notifications, so neither feature imports the other
  const severities = useAppSelector(selectNotifySeverities);

  return (
    <header className="app-header">
      <div className="header-spacer" />
      <div className="header-actions">
        <NotificationBell severities={severities} />
        <Button
          variant="ghost"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title="Toggle theme"
        >
          {theme === 'dark' ? '☀' : '☾'}
        </Button>
        {user && (
          <div className="header-user">
            <span className="header-user-name">{user.name}</span>
            {role && <span className={`badge badge-role-${role}`}>{capitalize(role)}</span>}
          </div>
        )}
        <Button variant="secondary" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
