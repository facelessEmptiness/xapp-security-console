import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Role } from '../../../shared/types';
import { getErrorMessage } from '../../../shared/lib';
import { EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import { useGetMeQuery } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';

interface Props {
  /** Allowed roles; any authenticated user when omitted */
  roles?: Role[];
  children?: ReactNode;
}

/**
 * Guards a route branch: no token → /login (remembering where the user was);
 * token without user (page reload) → restores the user via GET /auth/me.
 */
export function ProtectedRoute({ roles, children }: Props) {
  const { token, user, role } = useAuth();
  const location = useLocation();
  const { isError, error, refetch } = useGetMeQuery(undefined, { skip: !token || user !== null });

  if (!token) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!user) {
    if (isError)
      return (
        <ErrorState
          title="Could not restore session"
          message={getErrorMessage(error)}
          onRetry={refetch}
        />
      );
    return <Spinner label="Restoring session…" />;
  }
  if (roles && (!role || !roles.includes(role))) {
    return <EmptyState message="You do not have access to this page." />;
  }
  return children ?? <Outlet />;
}
