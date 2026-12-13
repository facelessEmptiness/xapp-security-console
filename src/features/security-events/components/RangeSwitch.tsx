import type { TimelineRange } from '../../../shared/types';

const RANGES: TimelineRange[] = ['6h', '24h'];

interface Props {
  value: TimelineRange;
  onChange: (range: TimelineRange) => void;
}

export function RangeSwitch({ value, onChange }: Props) {
  return (
    <div className="segmented" role="group" aria-label="Time range">
      {RANGES.map((r) => (
        <button key={r} type="button" aria-pressed={value === r} onClick={() => onChange(r)}>
          Last {r}
        </button>
      ))}
    </div>
  );
}
