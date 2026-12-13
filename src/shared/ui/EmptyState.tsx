export function EmptyState({ message = 'Nothing to show yet.' }: { message?: string }) {
  return <div className="state state-empty">{message}</div>;
}
