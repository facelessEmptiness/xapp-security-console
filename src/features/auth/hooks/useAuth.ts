import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../../../shared/hooks';
import { useLoginMutation, type LoginRequest } from '../api/authApi';
import { logout, selectRole, selectToken, selectUser } from '../model/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const token = useAppSelector(selectToken);
  const user = useAppSelector(selectUser);
  const role = useAppSelector(selectRole);
  const signOut = useCallback(() => dispatch(logout()), [dispatch]);
  return { token, user, role, isAuthenticated: token !== null, logout: signOut };
}

export function useLogin() {
  const [mutate, { isLoading, error, reset }] = useLoginMutation();
  const login = useCallback((credentials: LoginRequest) => mutate(credentials).unwrap(), [mutate]);
  return { login, isLoading, error, reset };
}
