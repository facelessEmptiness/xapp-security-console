import { http, HttpResponse } from 'msw';
import { SEVERITIES, type EventType, type Severity } from '../../shared/types';
import { addEvent } from '../data/events';
import {
  addNotification,
  findNotification,
  generation,
  notifications,
} from '../data/notifications';
import { xapps } from '../data/xapps';
import { API, errorResponse, maybeFail, requireUser, withDelay } from './utils';

const GENERATE_EVERY_MS = 40_000;

const TEMPLATES: { type: EventType; severity: Severity; text: (name: string) => string }[] = [
  { type: 'auth_failure', severity: 'medium', text: (n) => `Failed mTLS handshake from ${n}` },
  {
    type: 'auth_failure',
    severity: 'high',
    text: (n) => `Burst of OAuth2 token rejections for ${n}`,
  },
  {
    type: 'unauthorized_call',
    severity: 'high',
    text: (n) => `Blocked E2:control call without permission from ${n}`,
  },
  {
    type: 'unauthorized_call',
    severity: 'low',
    text: (n) => `Denied SDL:read outside granted namespace for ${n}`,
  },
  { type: 'anomaly', severity: 'critical', text: (n) => `Abnormal A1 policy write rate from ${n}` },
  { type: 'anomaly', severity: 'medium', text: (n) => `Unusual E2 indication volume from ${n}` },
];

/** Simulates live traffic: at most one new alert (and its event) per 40 s of polling */
function maybeGenerate() {
  if (Date.now() - generation.lastAt < GENERATE_EVERY_MS) return;
  generation.lastAt = Date.now();
  const candidates = xapps.filter((x) => x.status !== 'revoked');
  if (!candidates.length) return;
  const xapp = candidates[Math.floor(Math.random() * candidates.length)];
  const template = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
  addEvent(template.type, xapp.id, template.severity);
  addNotification(template.severity, template.text(xapp.name));
}

export const notificationsHandlers = [
  http.get(`${API}/notifications`, async ({ request }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    maybeGenerate();
    const param = new URL(request.url).searchParams.get('severity');
    if (!param) return HttpResponse.json(notifications);
    const wanted = param
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const unknown = wanted.filter((s) => !SEVERITIES.includes(s as Severity));
    if (unknown.length) return errorResponse(400, `Unknown severity: ${unknown.join(', ')}`);
    return HttpResponse.json(notifications.filter((n) => wanted.includes(n.severity)));
  }),

  http.patch<{ id: string }>(`${API}/notifications/:id/read`, async ({ request, params }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const notification = findNotification(params.id);
    if (!notification) return errorResponse(404, `Notification ${params.id} not found`);
    notification.read = true;
    return HttpResponse.json(notification);
  }),
];
