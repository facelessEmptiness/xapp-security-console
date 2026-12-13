import type { EventType, Severity } from '../../shared/types';
import { HOUR, mulberry32, pick } from './prng';
import { xapps } from './xapps';

export interface MockSecurityEvent {
  id: string;
  type: EventType;
  severity: Severity;
  xappId: string;
  timestamp: string;
}

const rand = mulberry32(7);
const now = Date.now();

// Events per hour for each type: enough to make the charts interesting
const RATES: Record<EventType, number> = {
  auth_failure: 6,
  unauthorized_call: 4,
  anomaly: 2,
  access_revoked: 0.1,
};
const SEVERITY_BY_TYPE: Record<EventType, Severity[]> = {
  auth_failure: ['low', 'medium', 'medium', 'high'],
  unauthorized_call: ['medium', 'high', 'high'],
  anomaly: ['low', 'medium', 'high', 'critical'],
  access_revoked: ['critical'],
};

let seq = 0;
const nextId = () => `evt-${++seq}`;

function generate(): MockSecurityEvent[] {
  const list: MockSecurityEvent[] = [];
  for (let h = 0; h < 24; h++) {
    // A burst in the afternoon of the window makes the timeline less flat
    const burst = h >= 14 && h <= 16 ? 2.5 : 1;
    for (const type of Object.keys(RATES) as EventType[]) {
      const count = Math.floor(RATES[type] * burst * (0.5 + rand()));
      for (let i = 0; i < count; i++) {
        list.push({
          id: nextId(),
          type,
          severity: pick(rand, SEVERITY_BY_TYPE[type]),
          xappId: pick(rand, xapps).id,
          timestamp: new Date(now - (24 - h) * HOUR + Math.floor(rand() * HOUR)).toISOString(),
        });
      }
    }
  }
  return list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** Mutable in-memory store, newest first */
export const events: MockSecurityEvent[] = generate();

export function addEvent(
  type: EventType,
  xappId: string,
  severity: Severity = pick(Math.random, SEVERITY_BY_TYPE[type]),
) {
  const event: MockSecurityEvent = {
    id: nextId(),
    type,
    severity,
    xappId,
    timestamp: new Date().toISOString(),
  };
  events.unshift(event);
  return event;
}

export const eventsSince = (from: number) => events.filter((e) => Date.parse(e.timestamp) >= from);
