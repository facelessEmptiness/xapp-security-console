import { formatDateTime } from '../../../shared/lib';
import type { AuthAttempt } from '../../../shared/types';
import { EmptyState } from '../../../shared/ui';

export function AuthAttemptsTable({ attempts }: { attempts: AuthAttempt[] }) {
  if (attempts.length === 0) return <EmptyState message="No authentication attempts recorded." />;
  const sorted = [...attempts].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Method</th>
            <th>Result</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((a) => (
            <tr key={a.id}>
              <td>{formatDateTime(a.timestamp)}</td>
              <td>{a.method}</td>
              <td>
                <span className={`badge ${a.success ? 'badge-success' : 'badge-critical'}`}>
                  {a.success ? 'Success' : 'Failed'}
                </span>
              </td>
              <td className="muted">{a.reason ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
