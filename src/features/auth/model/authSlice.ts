import { createSlice } from '@reduxjs/toolkit';
import { sessionEnded } from '../../../shared/model/sessionEnded';
import type { Role, User } from '../../../shared/types';
import { authApi } from '../api/authApi';

/** localStorage key; app/store persists the token under it */
export const TOKEN_STORAGE_KEY = 'token';

export interface AuthState {
  token: string | null;
  user: User | null;
  role: Role | null;
}

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

const initialState: AuthState = { token: readToken(), user: null, role: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(sessionEnded, () => ({ token: null, user: null, role: null }))
      .addMatcher(authApi.endpoints.login.matchFulfilled, (state, { payload }) => {
        state.token = payload.token;
        state.user = payload.user;
        state.role = payload.user.role;
      })
      .addMatcher(authApi.endpoints.getMe.matchFulfilled, (state, { payload }) => {
        state.user = payload;
        state.role = payload.role;
      });
  },
});

export const authReducer = authSlice.reducer;

/** Logout is the shared session-end action, so every slice resets itself */
export const logout = sessionEnded;

// Selectors are typed structurally to avoid a cycle with app/store
type WithAuth = { auth: AuthState };
export const selectToken = (s: WithAuth) => s.auth.token;
export const selectUser = (s: WithAuth) => s.auth.user;
export const selectRole = (s: WithAuth) => s.auth.role;
