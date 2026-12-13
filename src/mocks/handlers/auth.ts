import { http, HttpResponse } from 'msw';
import { findByCredentials, TOKEN_PREFIX, toUser } from '../data/users';
import { API, errorResponse, maybeFail, requireUser, withDelay } from './utils';

interface LoginBody {
  email?: string;
  password?: string;
}

export const authHandlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    await withDelay();
    // Only `?fail=1` here: the global toggle must not lock the user out
    if (new URL(request.url).searchParams.get('fail') === '1')
      return errorResponse(500, 'Simulated server error');
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (!body.email || !body.password) return errorResponse(400, 'Email and password are required');
    const account = findByCredentials(body.email, body.password);
    if (!account) return errorResponse(401, 'Invalid email or password');
    return HttpResponse.json({ token: `${TOKEN_PREFIX}${account.id}`, user: toUser(account) });
  }),

  http.get(`${API}/auth/me`, async ({ request }) => {
    await withDelay();
    const user = requireUser(request);
    if (user instanceof Response) return user;
    return maybeFail(request) ?? HttpResponse.json(user);
  }),
];
