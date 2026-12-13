import type { AuthAttempt, Permission, XApp, XAppDetails, XAppStatus } from '../../shared/types';
import { HOUR, mulberry32, pick } from './prng';

const rand = mulberry32(42);
const now = Date.now();

const FAILURE_REASONS = [
  'Certificate expired',
  'Unknown client certificate',
  'Invalid token signature',
  'Token expired',
  'Scope not granted',
];

function makeAuthAttempts(xappId: string, failureRate: number): AuthAttempt[] {
  const count = 6 + Math.floor(rand() * 7);
  let ts = now - Math.floor(rand() * 20 * 60 * 1000);
  const attempts: AuthAttempt[] = [];
  for (let i = 0; i < count; i++) {
    const success = rand() >= failureRate;
    attempts.push({
      id: `${xappId}-aa-${i + 1}`,
      timestamp: new Date(ts).toISOString(),
      success,
      method: rand() < 0.6 ? 'mTLS' : 'OAuth2',
      ...(success ? {} : { reason: pick(rand, FAILURE_REASONS) }),
    });
    ts -= Math.floor((0.2 + rand() * 2) * HOUR);
  }
  return attempts; // newest first
}

interface Seed {
  name: string;
  vendor: string;
  version: string;
  status: XAppStatus;
  permissions: Permission[];
  failureRate: number;
}

const seeds: Seed[] = [
  {
    name: 'Traffic Steering',
    vendor: 'Nokia',
    version: '2.4.1',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:control', 'E2:indication', 'A1:policy-read'],
    failureRate: 0.05,
  },
  {
    name: 'QoS Optimizer',
    vendor: 'Ericsson',
    version: '1.9.0',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:indication', 'A1:policy-read', 'A1:policy-write'],
    failureRate: 0.1,
  },
  {
    name: 'Anomaly Detector',
    vendor: 'Mavenir',
    version: '0.8.3',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:indication', 'SDL:read', 'SDL:write'],
    failureRate: 0.15,
  },
  {
    name: 'Energy Saver',
    vendor: 'Samsung',
    version: '3.1.0',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:control', 'O1:config'],
    failureRate: 0.05,
  },
  {
    name: 'KPI Monitor',
    vendor: 'VIAVI',
    version: '1.2.7',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:indication', 'SDL:read'],
    failureRate: 0.08,
  },
  {
    name: 'Load Balancer',
    vendor: 'Radisys',
    version: '2.0.0',
    status: 'suspended',
    permissions: ['E2:subscribe', 'E2:control', 'SDL:read'],
    failureRate: 0.45,
  },
  {
    name: 'Interference Manager',
    vendor: 'Parallel Wireless',
    version: '1.5.2',
    status: 'active',
    permissions: ['E2:subscribe', 'E2:control', 'A1:policy-read', 'SDL:read'],
    failureRate: 0.2,
  },
  {
    name: 'Legacy Slicing Agent',
    vendor: 'Unknown Labs',
    version: '0.3.0',
    status: 'revoked',
    permissions: [],
    failureRate: 0.7,
  },
];

/** Mutable in-memory store; handlers change it in place */
export const xapps: XAppDetails[] = seeds.map(({ failureRate, ...seed }, i) => {
  const id = `xapp-${String(i + 1).padStart(3, '0')}`;
  const authAttempts = makeAuthAttempts(id, failureRate);
  return { id, ...seed, lastAuthAt: authAttempts[0].timestamp, authAttempts };
});

export const findXApp = (id: string) => xapps.find((x) => x.id === id);

export const toListItem = ({ authAttempts: _authAttempts, ...xapp }: XAppDetails): XApp => xapp;
