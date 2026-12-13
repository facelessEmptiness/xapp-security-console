import type { AppNotification, Severity } from '../../shared/types';

const now = Date.now();
const MIN = 60 * 1000;

let seq = 0;
const nextId = () => `ntf-${++seq}`;

const seed = (
  severity: Severity,
  message: string,
  minutesAgo: number,
  read = false,
): AppNotification => ({
  id: nextId(),
  severity,
  message,
  createdAt: new Date(now - minutesAgo * MIN).toISOString(),
  read,
});

/** Mutable in-memory store, newest first */
export const notifications: AppNotification[] = [
  seed('high', 'Repeated mTLS failures from Load Balancer (xapp-006)', 4),
  seed('medium', 'Unauthorized E2:control call blocked for KPI Monitor', 18),
  seed('critical', 'Anomalous SDL write volume from Anomaly Detector', 42),
  seed('low', 'Traffic Steering certificate expires in 14 days', 95, true),
  seed('medium', 'A1 policy read spike from QoS Optimizer', 160, true),
  seed('critical', 'Access revoked for Legacy Slicing Agent', 300, true),
];

export function addNotification(severity: Severity, message: string): AppNotification {
  const n: AppNotification = {
    id: nextId(),
    severity,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };
  notifications.unshift(n);
  return n;
}

export const findNotification = (id: string) => notifications.find((n) => n.id === id);

/** When the last alert was generated; the list handler adds a new one every 40 s */
export const generation = { lastAt: Date.now() };
