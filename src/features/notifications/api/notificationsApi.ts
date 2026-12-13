import { baseApi } from '../../../shared/api/baseApi';
import type { AppNotification } from '../../../shared/types';

/** `undefined` means all severities; otherwise a comma-separated list such as `high,critical` */
export type SeverityParam = string | undefined;

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getNotifications: build.query<AppNotification[], SeverityParam>({
      query: (severity) => ({ url: '/notifications', params: severity ? { severity } : undefined }),
      providesTags: (result) => [
        { type: 'Notification', id: 'LIST' },
        ...(result ?? []).map((n) => ({ type: 'Notification' as const, id: n.id })),
      ],
    }),
    // "Active alerts" on the dashboard counts unread high/critical notifications,
    // so the summary is refetched as well
    markNotificationRead: build.mutation<AppNotification, string>({
      query: (id) => ({ url: `/notifications/${encodeURIComponent(id)}/read`, method: 'PATCH' }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Notification', id }, 'SecurityEvent'],
    }),
  }),
});

export const { useGetNotificationsQuery, useMarkNotificationReadMutation } = notificationsApi;
