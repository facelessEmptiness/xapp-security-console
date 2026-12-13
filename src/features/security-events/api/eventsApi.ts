import { baseApi } from '../../../shared/api/baseApi';
import type { SecuritySummary, TimelinePoint, TimelineRange } from '../../../shared/types';

export const eventsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSummary: build.query<SecuritySummary, void>({
      query: () => '/events/summary',
      providesTags: ['SecurityEvent'],
    }),
    getTimeline: build.query<TimelinePoint[], TimelineRange>({
      query: (range) => ({ url: '/events/timeline', params: { range } }),
      providesTags: ['SecurityEvent'],
    }),
  }),
});

export const { useGetSummaryQuery, useGetTimelineQuery } = eventsApi;
