import { useState } from 'react';
import { getErrorMessage } from '../../../shared/lib';
import type { TimelineRange } from '../../../shared/types';
import { Button, Card, EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import { EventsByTypeChart } from '../components/EventsByTypeChart';
import { EventsTimelineChart, EventsTimelineTable } from '../components/EventsTimelineChart';
import { KpiTile } from '../components/KpiTile';
import { RangeSwitch } from '../components/RangeSwitch';
import { useSecuritySummary } from '../hooks/useSecuritySummary';

export default function DashboardContainer() {
  const [range, setRange] = useState<TimelineRange>('24h');
  const [showTable, setShowTable] = useState(false);
  const { summary, timeline, byType, isFetching, refetchAll } = useSecuritySummary(range);

  let kpis;
  if (summary.isError)
    kpis = (
      <Card>
        <ErrorState
          title="Could not load the summary"
          message={getErrorMessage(summary.error)}
          onRetry={summary.refetch}
        />
      </Card>
    );
  else if (summary.isLoading || !summary.data)
    kpis = (
      <Card>
        <Spinner label="Loading summary…" />
      </Card>
    );
  else {
    const s = summary.data;
    kpis = (
      <div className="grid grid-kpi">
        <KpiTile label="Failed auth" value={s.failedAuth24h} hint="last 24 h" />
        <KpiTile label="Blocked calls" value={s.blockedCalls24h} hint="last 24 h" />
        <KpiTile label="Anomalies" value={s.anomalies24h} hint="last 24 h" />
        <KpiTile label="Active alerts" value={s.activeAlerts} hint="unread high & critical" alert />
        <KpiTile label="Revoked xApps" value={s.revokedXApps} hint="total" />
      </div>
    );
  }

  const isEmpty = timeline.data?.every(
    (p) => p.auth_failure + p.unauthorized_call + p.anomaly + p.access_revoked === 0,
  );

  let timelineBody;
  let byTypeBody;
  if (timeline.isError) {
    const err = (
      <ErrorState
        title="Could not load the timeline"
        message={getErrorMessage(timeline.error)}
        onRetry={timeline.refetch}
      />
    );
    timelineBody = err;
    byTypeBody = err;
  } else if (timeline.isLoading || !timeline.data || !byType) {
    timelineBody = <Spinner label="Loading timeline…" />;
    byTypeBody = <Spinner label="Loading…" />;
  } else if (isEmpty) {
    timelineBody = <EmptyState message={`No security events in the last ${range}.`} />;
    byTypeBody = <EmptyState message="Nothing to break down." />;
  } else {
    timelineBody = showTable ? (
      <EventsTimelineTable points={timeline.data} />
    ) : (
      <EventsTimelineChart points={timeline.data} />
    );
    byTypeBody = <EventsByTypeChart rows={byType} />;
  }

  return (
    <>
      <div className="page-header">
        <h1>Security dashboard</h1>
        <div className="toolbar">
          <RangeSwitch value={range} onChange={setRange} />
          <Button variant="secondary" onClick={refetchAll} disabled={isFetching}>
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </div>
      {kpis}
      <div className="grid grid-2">
        <Card
          title={`Events per hour, last ${range}`}
          actions={
            <Button
              variant="ghost"
              onClick={() => setShowTable((v) => !v)}
              disabled={!timeline.data}
            >
              {showTable ? 'Show chart' : 'Show table'}
            </Button>
          }
        >
          {timelineBody}
        </Card>
        <Card title={`Events by type, last ${range}`}>{byTypeBody}</Card>
      </div>
    </>
  );
}
