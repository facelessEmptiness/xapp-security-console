import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TooltipContentProps } from 'recharts';
import { formatHour, formatNumber, humanize } from '../../../shared/lib';
import { EVENT_TYPES, type TimelinePoint } from '../../../shared/types';
import { EVENT_COLORS } from './eventColors';

const axisTick = { fill: 'var(--chart-axis)', fontSize: 12 };

function TimelineTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as TimelinePoint | undefined;
  if (!active || !point) return null;
  const total = EVENT_TYPES.reduce((sum, t) => sum + point[t], 0);
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{formatHour(point.bucket)}</div>
      {/* Same order as the stack, top to bottom */}
      {[...EVENT_TYPES].reverse().map((type) => (
        <div key={type} className="chart-tooltip-row">
          <span className="chart-swatch" style={{ background: EVENT_COLORS[type] }} />
          <span>{humanize(type)}</span>
          <span>{formatNumber(point[type])}</span>
        </div>
      ))}
      <div className="chart-tooltip-row muted">
        <span>Total</span>
        <span>{formatNumber(total)}</span>
      </div>
    </div>
  );
}

/** Stacked area of events per hourly bucket */
export function EventsTimelineChart({ points }: { points: TimelinePoint[] }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="0" vertical={false} />
          <XAxis
            dataKey="bucket"
            tickFormatter={formatHour}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid)' }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            content={TimelineTooltip}
            cursor={{ stroke: 'var(--chart-axis)', strokeWidth: 1, strokeDasharray: '3 3' }}
          />
          <Legend
            iconType="square"
            itemSorter={null}
            iconSize={10}
            formatter={(value: string) => (
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{value}</span>
            )}
          />
          {EVENT_TYPES.map((type) => (
            <Area
              key={type}
              type="monotone"
              dataKey={type}
              name={humanize(type)}
              stackId="events"
              stroke={EVENT_COLORS[type]}
              strokeWidth={2}
              fill={EVENT_COLORS[type]}
              fillOpacity={0.35}
              activeDot={{ r: 4, stroke: 'var(--surface)', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Table view of the same data: the accessible alternative to the chart */
export function EventsTimelineTable({ points }: { points: TimelinePoint[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Hour</th>
            {EVENT_TYPES.map((t) => (
              <th key={t} className="num">
                {humanize(t)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.bucket}>
              <td>{formatHour(p.bucket)}</td>
              {EVENT_TYPES.map((t) => (
                <td key={t} className="num">
                  {formatNumber(p[t])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
