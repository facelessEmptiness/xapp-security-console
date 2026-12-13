import { http, HttpResponse } from 'msw';
import {
  ALL_PERMISSIONS,
  XAPP_STATUSES,
  type Permission,
  type XAppStatus,
} from '../../shared/types';
import { addEvent } from '../data/events';
import { addNotification } from '../data/notifications';
import { findXApp, toListItem, xapps } from '../data/xapps';
import { API, errorResponse, maybeFail, requireUser, withDelay } from './utils';

type IdParams = { id: string };

const isPermission = (p: unknown): p is Permission =>
  typeof p === 'string' && (ALL_PERMISSIONS as readonly string[]).includes(p);

export const xappsHandlers = [
  http.get(`${API}/xapps`, async ({ request }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const status = new URL(request.url).searchParams.get('status');
    if (status && status !== 'all' && !XAPP_STATUSES.includes(status as XAppStatus)) {
      return errorResponse(400, `Unknown status "${status}"`);
    }
    const list = status && status !== 'all' ? xapps.filter((x) => x.status === status) : xapps;
    return HttpResponse.json(list.map(toListItem));
  }),

  http.get<IdParams>(`${API}/xapps/:id`, async ({ request, params }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const xapp = findXApp(params.id);
    return xapp ? HttpResponse.json(xapp) : errorResponse(404, `xApp ${params.id} not found`);
  }),

  http.patch<IdParams>(`${API}/xapps/:id/permissions`, async ({ request, params }) => {
    await withDelay();
    const user = requireUser(request, { admin: true });
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const xapp = findXApp(params.id);
    if (!xapp) return errorResponse(404, `xApp ${params.id} not found`);
    if (xapp.status === 'revoked')
      return errorResponse(409, 'Permissions of a revoked xApp cannot be changed');

    const body = (await request.json().catch(() => null)) as { permissions?: unknown } | null;
    if (!body || !Array.isArray(body.permissions))
      return errorResponse(400, 'Body must be { permissions: string[] }');
    const invalid = body.permissions.filter((p) => !isPermission(p));
    if (invalid.length) return errorResponse(400, `Unknown permissions: ${invalid.join(', ')}`);

    // Deduplicate and keep the canonical order
    xapp.permissions = ALL_PERMISSIONS.filter((p) => (body.permissions as unknown[]).includes(p));
    return HttpResponse.json(toListItem(xapp));
  }),

  http.post<IdParams>(`${API}/xapps/:id/revoke`, async ({ request, params }) => {
    await withDelay();
    const user = requireUser(request, { admin: true });
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const xapp = findXApp(params.id);
    if (!xapp) return errorResponse(404, `xApp ${params.id} not found`);
    if (xapp.status === 'revoked') return errorResponse(409, `${xapp.name} is already revoked`);

    xapp.status = 'revoked';
    xapp.permissions = [];
    // Side effects that make the dashboard and the bell change after a revoke
    addEvent('access_revoked', xapp.id, 'critical');
    addNotification('critical', `Access revoked for ${xapp.name} by ${user.name}`);
    return HttpResponse.json(toListItem(xapp));
  }),
];
