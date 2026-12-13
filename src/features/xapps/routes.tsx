import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

const XAppListContainer = lazy(() => import('./containers/XAppListContainer'));
const XAppDetailsContainer = lazy(() => import('./containers/XAppDetailsContainer'));

/** Routes inside the protected layout (AppLayout provides Suspense) */
export const xappsRoutes: RouteObject[] = [
  { path: 'xapps', element: <XAppListContainer /> },
  { path: 'xapps/:id', element: <XAppDetailsContainer /> },
];
