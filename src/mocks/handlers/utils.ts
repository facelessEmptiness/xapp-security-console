import { delay, HttpResponse } from 'msw';
import type { User } from '../../shared/types';
import { findByToken } from '../data/users';

export const API = '/api';

export const errorResponse = (status: number, message: string) =>
  HttpResponse.json({ message }, { status });

/** Artificial latency of 300–800 ms so loading states are visible */
export const withDelay = () => delay(300 + Math.floor(Math.random() * 500));

/**
 * Resolves the user from the Bearer token.
 * Returns an error response instead: 401 without a valid token, 403 when an admin is required.
 */
export function requireUser(request: Request, options: { admin?: boolean } = {}): User | Response {
  const header = request.headers.get('Authorization') ?? '';
  const user = header.startsWith('Bearer ') ? findByToken(header.slice(7)) : undefined;
  if (!user) return errorResponse(401, 'Not authenticated');
  if (options.admin && user.role !== 'admin')
    return errorResponse(403, 'Only administrators can do this');
  return user;
}

const failToggleOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('mockFail') === '1';
  } catch {
    return false;
  }
};

/** HTTP 500 on `?fail=1`, when `localStorage.mockFail === '1'`, or randomly with the given probability */
export function maybeFail(request: Request, randomRate = 0): Response | null {
  const forced = new URL(request.url).searchParams.get('fail') === '1';
  if (forced || failToggleOn() || Math.random() < randomRate) {
    return errorResponse(500, 'Simulated server error');
  }
  return null;
}
