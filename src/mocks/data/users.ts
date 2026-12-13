import type { User } from '../../shared/types';

interface MockAccount extends User {
  password: string;
}

export const accounts: MockAccount[] = [
  { id: 'u-1', name: 'Alice Admin', email: 'admin@ran.lab', role: 'admin', password: 'admin123' },
  {
    id: 'u-2',
    name: 'Andrew Analyst',
    email: 'analyst@ran.lab',
    role: 'analyst',
    password: 'analyst123',
  },
];

export const TOKEN_PREFIX = 'mock-token-';

export const toUser = ({ password: _password, ...user }: MockAccount): User => user;

export const findByCredentials = (email: string, password: string) =>
  accounts.find(
    (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password,
  );

export function findByToken(token: string): User | undefined {
  if (!token.startsWith(TOKEN_PREFIX)) return undefined;
  const account = accounts.find((a) => a.id === token.slice(TOKEN_PREFIX.length));
  return account && toUser(account);
}
