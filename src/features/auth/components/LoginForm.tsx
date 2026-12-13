import { useState, type FormEvent } from 'react';
import { Button } from '../../../shared/ui';

interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

interface Props {
  isLoading: boolean;
  errorMessage?: string;
  demoAccounts: DemoAccount[];
  onSubmit: (email: string, password: string) => void;
}

export function LoginForm({ isLoading, errorMessage, demoAccounts, onSubmit }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(email.trim(), password);
  };

  return (
    <form className="form login-form" onSubmit={handleSubmit} noValidate>
      <h1 className="login-title">xApp Security Console</h1>
      <p className="muted">Sign in to monitor Near-RT RIC xApps</p>

      <label className="form-field">
        <span>Email</span>
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label className="form-field">
        <span>Password</span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <Button type="submit" disabled={isLoading || !email || !password}>
        {isLoading ? 'Signing in…' : 'Sign in'}
      </Button>

      <div className="demo-accounts">
        <span className="muted">Demo accounts:</span>
        {demoAccounts.map((a) => (
          <Button
            key={a.email}
            variant="ghost"
            onClick={() => {
              setEmail(a.email);
              setPassword(a.password);
            }}
          >
            {a.label}
          </Button>
        ))}
      </div>
    </form>
  );
}
