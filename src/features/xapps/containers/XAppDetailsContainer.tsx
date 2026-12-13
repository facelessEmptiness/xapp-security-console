import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../shared/hooks';
import { getErrorMessage } from '../../../shared/lib';
import { Card, EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import {
  useGetXAppQuery,
  useRevokeXAppMutation,
  useUpdatePermissionsMutation,
} from '../api/xappsApi';
import { AuthAttemptsTable } from '../components/AuthAttemptsTable';
import { PermissionEditor } from '../components/PermissionEditor';
import { RevokePanel } from '../components/RevokePanel';
import { XAppInfo } from '../components/XAppInfo';
import { xappSelected } from '../model/xappsSlice';

export default function XAppDetailsContainer() {
  const { id = '' } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  // Read the role straight from the store: features do not import each other
  const isAdmin = useAppSelector((state) => state.auth.role === 'admin');

  const { data, isLoading, isError, error, refetch } = useGetXAppQuery(id, { skip: !id });
  const [updatePermissions, updateState] = useUpdatePermissionsMutation();
  const [revokeXApp, revokeState] = useRevokeXAppMutation();

  useEffect(() => {
    dispatch(xappSelected(id));
    return () => {
      dispatch(xappSelected(null));
    };
  }, [dispatch, id]);

  const back = (
    <Link to="/xapps" className="back-link">
      ← All xApps
    </Link>
  );

  if (isLoading) return <Spinner label="Loading xApp…" />;
  if (isError)
    return (
      <>
        {back}
        <ErrorState
          title="Could not load xApp"
          message={getErrorMessage(error)}
          onRetry={refetch}
        />
      </>
    );
  if (!data)
    return (
      <>
        {back}
        <EmptyState message="xApp not found." />
      </>
    );

  const isRevoked = data.status === 'revoked';
  const readOnlyReason = !isAdmin
    ? 'Only administrators can change permissions.'
    : isRevoked
      ? 'This xApp is revoked; its permissions cannot be changed.'
      : undefined;

  return (
    <>
      {back}
      <div className="page-header">
        <h1>{data.name}</h1>
      </div>
      <div className="grid grid-2">
        <Card title="Overview">
          <XAppInfo xapp={data} />
        </Card>
        <Card title={`Permissions (${data.permissions.length})`}>
          <PermissionEditor
            key={data.permissions.join(',')}
            permissions={data.permissions}
            readOnly={!isAdmin || isRevoked}
            readOnlyReason={readOnlyReason}
            isSaving={updateState.isLoading}
            error={updateState.isError ? getErrorMessage(updateState.error) : undefined}
            onSave={(permissions) => void updatePermissions({ id: data.id, permissions })}
          />
        </Card>
      </div>
      {isAdmin && !isRevoked && (
        <Card title="Revoke access">
          <RevokePanel
            xappName={data.name}
            isRevoking={revokeState.isLoading}
            error={revokeState.isError ? getErrorMessage(revokeState.error) : undefined}
            onRevoke={() => void revokeXApp(data.id)}
          />
        </Card>
      )}
      <Card title="Authentication attempts">
        <AuthAttemptsTable attempts={data.authAttempts} />
      </Card>
    </>
  );
}
