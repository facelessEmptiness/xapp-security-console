import { useCallback, useMemo } from 'react';
import {
  EVENT_TYPES,
  type EventType,
  type TimelinePoint,
  type TimelineRange,
} from '../../../shared/types';
import { useGetSummaryQuery, useGetTimelineQuery } from '../api/eventsApi';

export interface TypeCount {
  type: EventType;
  count: number;
}

/** Totals per event type over the selected range, in the fixed EVENT_TYPES order */
export function countByType(points: TimelinePoint[]): TypeCount[] {
  return EVENT_TYPES.map((type) => ({ type, count: points.reduce((sum, p) => sum + p[type], 0) }));
}

/**
 * Combines the dashboard queries. Each block keeps its own loading/error state,
 * so a failed timeline does not hide the KPIs.
 */
export function useSecuritySummary(range: TimelineRange) {
  const summary = useGetSummaryQuery();
  // currentData is undefined while another range loads, so the chart never shows the wrong range
  const timeline = useGetTimelineQuery(range);

  const byType = useMemo(
    () => (timeline.currentData ? countByType(timeline.currentData) : undefined),
    [timeline.currentData],
  );

  const { refetch: refetchSummary } = summary;
  const { refetch: refetchTimeline } = timeline;
  const refetchAll = useCallback(() => {
    refetchSummary();
    refetchTimeline();
  }, [refetchSummary, refetchTimeline]);

  return {
    summary: {
      data: summary.data,
      isLoading: summary.isLoading,
      isError: summary.isError,
      error: summary.error,
      refetch: refetchSummary,
    },
    timeline: {
      data: timeline.currentData,
      isLoading: !timeline.currentData && timeline.isFetching,
      isError: timeline.isError,
      error: timeline.error,
      refetch: refetchTimeline,
    },
    byType,
    isFetching: summary.isFetching || timeline.isFetching,
    refetchAll,
  };
}
