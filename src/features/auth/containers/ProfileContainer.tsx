import { getErrorMessage } from '../../../shared/lib';
import { EmptyState, ErrorState, Spinner } from '../../../shared/ui';
import { useGetMeQuery } from '../api/authApi';
import { ProfileCard } from '../components/ProfileCard';

export default function ProfileContainer() {
  const { data, isLoading, isError, error, refetch } = useGetMeQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading) return <Spinner label="Loading profile…" />;
  if (isError)
    return (
      <ErrorState
        title="Could not load profile"
        message={getErrorMessage(error)}
        onRetry={refetch}
      />
    );
  if (!data) return <EmptyState message="No profile data." />;
  return <ProfileCard user={data} />;
}
