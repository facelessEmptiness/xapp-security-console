import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/lib';
import { LoginForm } from '../components/LoginForm';
import { useAuth, useLogin } from '../hooks/useAuth';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@ran.lab', password: 'admin123' },
  { label: 'Analyst', email: 'analyst@ran.lab', password: 'analyst123' },
];

interface FromState {
  from?: { pathname: string; search?: string };
}

export default function LoginPageContainer() {
  const { isAuthenticated } = useAuth();
  const { login, isLoading, error } = useLogin();
  const navigate = useNavigate();
  const from = (useLocation().state as FromState | null)?.from;
  const target = from ? `${from.pathname}${from.search ?? ''}` : '/dashboard';

  if (isAuthenticated) return <Navigate to={target} replace />;

  const handleSubmit = (email: string, password: string) => {
    login({ email, password })
      .then(() => navigate(target, { replace: true }))
      .catch(() => {
        // error is exposed by the mutation state
      });
  };

  return (
    <div className="login-page">
      <LoginForm
        isLoading={isLoading}
        errorMessage={error ? getErrorMessage(error) : undefined}
        demoAccounts={DEMO_ACCOUNTS}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
