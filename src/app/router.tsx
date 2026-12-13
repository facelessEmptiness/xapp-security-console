import { createBrowserRouter, Navigate } from 'react-router-dom';
import { authPublicRoutes, authRoutes, ProtectedRoute } from '../features/auth';
import { securityEventsRoutes } from '../features/security-events';
import { settingsRoutes } from '../features/settings';
import { xappsRoutes } from '../features/xapps';
import { AppLayout } from './layout/AppLayout';
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  ...authPublicRoutes,
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          ...securityEventsRoutes,
          ...xappsRoutes,
          ...settingsRoutes,
          ...authRoutes,
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
