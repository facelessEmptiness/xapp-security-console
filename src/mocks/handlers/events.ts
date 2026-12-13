import { http, HttpResponse } from 'msw';
import {
  EVENT_TYPES,
  type SecuritySummary,
  type TimelinePoint,
  type TimelineRange,
} from '../../shared/types';
import { eventsSince } from '../data/events';
import { HOUR } from '../data/prng';
import { notifications } from '../data/notifications';
import { xapps } from '../data/xapps';
import { API, errorResponse, maybeFail, requireUser, withDelay } from './utils';

const RANGE_HOURS: Record<TimelineRange, number> = { '6h': 6, '24h': 24 };

export const eventsHandlers = [
  http.get(`${API}/events/summary`, async ({ request }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const failed = maybeFail(request);
    if (failed) return failed;

    const last24h = eventsSince(Date.now() - 24 * HOUR);
    const count = (type: string) => last24h.filter((e) => e.type === type).length;
    const summary: SecuritySummary = {
      failedAuth24h: count('auth_failure'),
      blockedCalls24h: count('unauthorized_call'),
      anomalies24h: count('anomaly'),
      activeAlerts: notifications.filter(
        (n) => !n.read && (n.severity === 'high' || n.severity === 'critical'),
      ).length,
      revokedXApps: xapps.filter((x) => x.status === 'revoked').length,
    };
    return HttpResponse.json(summary);
  }),

  http.get(`${API}/events/timeline`, async ({ request }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    // 10% random failures so the Retry button is easy to show
    const failed = maybeFail(request, 0.1);
    if (failed) return failed;

    const range = (new URL(request.url).searchParams.get('range') ?? '24h') as TimelineRange;
    const hours = RANGE_HOURS[range];
    if (!hours) return errorResponse(400, `Unknown range "${range}", use 6h or 24h`);

    // Hourly buckets aligned to the hour; the last one is the current, partial hour
    const currentHour = Math.floor(Date.now() / HOUR) * HOUR;
    const start = currentHour - (hours - 1) * HOUR;
    const points: TimelinePoint[] = Array.from({ length: hours }, (_, i) => ({
      bucket: new Date(start + i * HOUR).toISOString(),
      ...(Object.fromEntries(EVENT_TYPES.map((t) => [t, 0])) as Record<
        (typeof EVENT_TYPES)[number],
        number
      >),
    }));
    for (const e of eventsSince(start)) {
      const index = Math.floor((Date.parse(e.timestamp) - start) / HOUR);
      if (index >= 0 && index < hours) points[index][e.type] += 1;
    }
    return HttpResponse.json(points);
  }),
];
