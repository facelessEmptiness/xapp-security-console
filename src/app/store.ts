import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { baseApi } from '../shared/api/baseApi';
import { sessionEnded } from '../shared/model/sessionEnded';
import { authReducer, TOKEN_STORAGE_KEY } from '../features/auth';
import { notificationsReducer } from '../features/notifications';
import { saveSettings, settingsReducer } from '../features/settings';
import { xappsReducer } from '../features/xapps';

const listener = createListenerMiddleware();

// Drop every cached server response when the session ends (logout or 401)
listener.startListening({
  actionCreator: sessionEnded,
  effect: (_action, api) => {
    api.dispatch(baseApi.util.resetApiState());
  },
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    xapps: xappsReducer,
    notifications: notificationsReducer,
    settings: settingsReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefault) => getDefault().prepend(listener.middleware).concat(baseApi.middleware),
});

// Persist the token and the settings only when they change
let lastToken = store.getState().auth.token;
let lastSettings = store.getState().settings;
store.subscribe(() => {
  const { auth, settings } = store.getState();
  if (auth.token !== lastToken) {
    lastToken = auth.token;
    if (auth.token) localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  if (settings !== lastSettings) {
    lastSettings = settings;
    saveSettings(settings);
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
