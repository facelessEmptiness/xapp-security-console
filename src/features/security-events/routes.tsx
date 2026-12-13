import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

const DashboardContainer = lazy(() => import('./containers/DashboardContainer'));

/** Routes inside the protected layout (AppLayout provides Suspense) */
export const securityEventsRoutes: RouteObject[] = [
  { path: 'dashboard', element: <DashboardContainer /> },
];
