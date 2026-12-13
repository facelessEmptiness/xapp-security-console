import { createSlice } from '@reduxjs/toolkit';
import { sessionEnded } from '../../../shared/model/sessionEnded';
import { notificationsApi } from '../api/notificationsApi';

export interface NotificationsState {
  isOpen: boolean;
  unreadCount: number;
}

const initialState: NotificationsState = { isOpen: false, unreadCount: 0 };

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    panelToggled(state) {
      state.isOpen = !state.isOpen;
    },
    panelClosed(state) {
      state.isOpen = false;
    },
    unreadCountCleared(state) {
      state.unreadCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sessionEnded, () => initialState)
      // Every poll recounts unread items in the (severity-filtered) list
      .addMatcher(notificationsApi.endpoints.getNotifications.matchFulfilled, (state, action) => {
        state.unreadCount = action.payload.filter((n) => !n.read).length;
      })
      // Instant feedback; the refetch triggered by invalidation confirms it
      .addMatcher(notificationsApi.endpoints.markNotificationRead.matchFulfilled, (state) => {
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      });
  },
  selectors: {
    selectNotificationsOpen: (state) => state.isOpen,
    selectUnreadCount: (state) => state.unreadCount,
  },
});

export const { panelToggled, panelClosed, unreadCountCleared } = notificationsSlice.actions;
export const { selectNotificationsOpen, selectUnreadCount } = notificationsSlice.selectors;
export const notificationsReducer = notificationsSlice.reducer;
