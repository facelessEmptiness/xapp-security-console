import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TooltipContentProps } from 'recharts';
import { formatNumber, humanize } from '../../../shared/lib';
import type { EventType } from '../../../shared/types';
import { EVENT_COLORS } from './eventColors';

export interface TypeCountRow {
  type: EventType;
  count: number;
}

const axisTick = { fill: 'var(--chart-axis)', fontSize: 12 };

function ByTypeTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as TypeCountRow | undefined;
  if (!active || !row) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-row">
        <span className="chart-swatch" style={{ background: EVENT_COLORS[row.type] }} />
        <span>{humanize(row.type)}</span>
        <span>{formatNumber(row.count)}</span>
      </div>
    </div>
  );
}

/** Horizontal bars, named on the axis and labelled with their value */
export function EventsByTypeChart({ rows }: { rows: TypeCountRow[] }) {
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 0, left: 8 }}
          barCategoryGap={14}
        >
          <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="type"
            tickFormatter={humanize}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid)' }}
            width={118}
          />
          <Tooltip content={ByTypeTooltip} cursor={{ fill: 'var(--surface-2)' }} />
          <Bar
            dataKey="count"
            name="Events"
            radius={[0, 4, 4, 0]}
            maxBarSize={28}
            minPointSize={2}
            isAnimationActive={false}
          >
            {rows.map((r) => (
              <Cell key={r.type} fill={EVENT_COLORS[r.type]} />
            ))}
            <LabelList
              dataKey="count"
              position="right"
              formatter={(v) => formatNumber(Number(v))}
              fill="var(--text)"
              fontSize={12}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
