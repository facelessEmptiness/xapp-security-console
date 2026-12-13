import type { SerializedError } from '@reduxjs/toolkit';
import { skipToken, type FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../shared/hooks';
import { SEVERITIES, type Severity } from '../../../shared/types';
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  type SeverityParam,
} from '../api/notificationsApi';
import {
  panelClosed,
  panelToggled,
  selectNotificationsOpen,
  selectUnreadCount,
  unreadCountCleared,
} from '../model/notificationsSlice';

const POLLING_MS = 15_000;

/** Stable cache key: all severities → no filter, otherwise a sorted list */
function toParam(severities: readonly Severity[]): SeverityParam {
  if (SEVERITIES.every((s) => severities.includes(s))) return undefined;
  return SEVERITIES.filter((s) => severities.includes(s)).join(',');
}

/**
 * Polls the notification list (filtered by the severities chosen in Settings)
 * and exposes the bell's open/unread state from the store.
 */
export function useNotifications(severities: readonly Severity[]) {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector(selectNotificationsOpen);
  const unreadCount = useAppSelector(selectUnreadCount);
  const disabled = severities.length === 0;

  const query = useGetNotificationsQuery(disabled ? skipToken : toParam(severities), {
    pollingInterval: POLLING_MS,
    skipPollingIfUnfocused: true,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [markError, setMarkError] = useState<FetchBaseQueryError | SerializedError | null>(null);

  // Nothing is fetched when every severity is muted, so the badge must not keep an old count
  useEffect(() => {
    if (disabled) dispatch(unreadCountCleared());
  }, [disabled, dispatch]);

  const markAsRead = useCallback(
    async (id: string) => {
      setPendingId(id);
      setMarkError(null);
      try {
        await markRead(id).unwrap();
      } catch (e) {
        setMarkError(e as FetchBaseQueryError | SerializedError);
      } finally {
        setPendingId(null);
      }
    },
    [markRead],
  );

  return {
    // currentData is cleared when the severity filter changes, so items of muted severities never linger
    notifications: query.currentData,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    disabled,
    unreadCount,
    isOpen,
    toggle: useCallback(() => dispatch(panelToggled()), [dispatch]),
    close: useCallback(() => dispatch(panelClosed()), [dispatch]),
    markAsRead,
    pendingId,
    markError,
  };
}
