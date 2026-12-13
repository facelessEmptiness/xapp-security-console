import { Link } from 'react-router-dom';
import { Card } from '../../shared/ui';

export function NotFound() {
  return (
    <Card title="Page not found">
      <div className="state">
        <p>The page you are looking for does not exist.</p>
        <Link to="/dashboard">Back to dashboard</Link>
      </div>
    </Card>
  );
}
