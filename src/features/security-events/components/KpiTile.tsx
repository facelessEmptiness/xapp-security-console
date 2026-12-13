import { formatNumber } from '../../../shared/lib';

interface Props {
  label: string;
  value: number;
  hint?: string;
  /** Highlights the value when it is above zero (e.g. open alerts) */
  alert?: boolean;
}

export function KpiTile({ label, value, hint, alert = false }: Props) {
  return (
    <div className={`kpi-tile ${alert && value > 0 ? 'kpi-tile-alert' : ''}`.trim()}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{formatNumber(value)}</span>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  );
}
