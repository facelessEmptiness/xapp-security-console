import type { EventType } from '../../../shared/types';

/**
 * Color follows the event type, never its rank: both charts use the same slot per type.
 * The slots are CSS variables (app/styles.css), so the light and dark themes swap in one place.
 */
export const EVENT_COLORS: Record<EventType, string> = {
  auth_failure: 'var(--chart-1)',
  unauthorized_call: 'var(--chart-2)',
  anomaly: 'var(--chart-3)',
  access_revoked: 'var(--chart-4)',
};
