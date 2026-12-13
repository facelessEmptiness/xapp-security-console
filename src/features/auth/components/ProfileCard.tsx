import type { User } from '../../../shared/types';
import { Card } from '../../../shared/ui';
import { capitalize } from '../../../shared/lib';

interface Props {
  user: User;
}

const ROLE_DESCRIPTION: Record<User['role'], string> = {
  admin: 'Can view all data, edit xApp permissions and revoke xApps.',
  analyst: 'Read-only access to xApps, security events and notifications.',
};

export function ProfileCard({ user }: Props) {
  return (
    <Card title="Profile">
      <dl className="details-list">
        <dt>Name</dt>
        <dd>{user.name}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Role</dt>
        <dd>
          <span className={`badge badge-role-${user.role}`}>{capitalize(user.role)}</span>
        </dd>
        <dt>Access</dt>
        <dd>{ROLE_DESCRIPTION[user.role]}</dd>
        <dt>User ID</dt>
        <dd>
          <code>{user.id}</code>
        </dd>
      </dl>
    </Card>
  );
}
