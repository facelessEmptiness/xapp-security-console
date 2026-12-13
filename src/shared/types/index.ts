export type Role = 'analyst' | 'admin';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type XAppStatus = 'active' | 'suspended' | 'revoked';
export const XAPP_STATUSES: XAppStatus[] = ['active', 'suspended', 'revoked'];

/** Permission names follow O-RAN Near-RT RIC interfaces */
export const ALL_PERMISSIONS = [
  'E2:subscribe',
  'E2:control',
  'E2:indication',
  'A1:policy-read',
  'A1:policy-write',
  'SDL:read',
  'SDL:write',
  'O1:config',
] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

export interface XApp {
  id: string;
  name: string;
  vendor: string;
  version: string;
  status: XAppStatus;
  permissions: Permission[];
  lastAuthAt: string;
}

export interface AuthAttempt {
  id: string;
  timestamp: string;
  success: boolean;
  method: 'mTLS' | 'OAuth2';
  reason?: string;
}

export interface XAppDetails extends XApp {
  authAttempts: AuthAttempt[];
}

export type EventType = 'auth_failure' | 'unauthorized_call' | 'anomaly' | 'access_revoked';
export const EVENT_TYPES: EventType[] = [
  'auth_failure',
  'unauthorized_call',
  'anomaly',
  'access_revoked',
];

export interface SecuritySummary {
  failedAuth24h: number;
  blockedCalls24h: number;
  anomalies24h: number;
  activeAlerts: number;
  revokedXApps: number;
}

export type TimelineRange = '6h' | '24h';

/** One time bucket with a count per event type */
export type TimelinePoint = { bucket: string } & Record<EventType, number>;

export interface AppNotification {
  id: string;
  severity: Severity;
  message: string;
  createdAt: string;
  read: boolean;
}
