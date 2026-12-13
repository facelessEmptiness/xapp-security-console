import { useState } from 'react';
import { Button } from '../../../shared/ui';

interface Props {
  xappName: string;
  isRevoking: boolean;
  error?: string;
  onRevoke: () => void;
}

/** Two-step revoke: the first click asks for confirmation */
export function RevokePanel({ xappName, isRevoking, error, onRevoke }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="form">
      <p className="muted">
        Revoking removes all permissions of <strong>{xappName}</strong> and blocks further calls.
        This cannot be undone.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {confirming ? (
        <div className="toolbar">
          <Button variant="danger" disabled={isRevoking} onClick={onRevoke}>
            {isRevoking ? 'Revoking…' : `Yes, revoke ${xappName}`}
          </Button>
          <Button variant="ghost" disabled={isRevoking} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="toolbar">
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Revoke access
          </Button>
        </div>
      )}
    </div>
  );
}
