import { StatusLabel } from "@/components/ui/status-label";

export function AccountStatus({
  banned,
  setupPending,
}: {
  banned: boolean;
  setupPending: boolean;
}) {
  if (banned) {
    return <StatusLabel tone="danger">Deactivated</StatusLabel>;
  }

  if (setupPending) {
    return <StatusLabel tone="pending">Setup pending</StatusLabel>;
  }

  return <StatusLabel tone="success">Active</StatusLabel>;
}
