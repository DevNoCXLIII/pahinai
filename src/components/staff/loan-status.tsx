import { StatusLabel } from "@/components/ui/status-label";

export function LoanStatus({
  status,
  overdue,
}: {
  status: string;
  overdue: boolean;
}) {
  if (status === "returned") {
    return <StatusLabel tone="success">Returned</StatusLabel>;
  }

  if (status === "lost") {
    return <StatusLabel tone="danger">Lost</StatusLabel>;
  }

  if (status === "damaged") {
    return <StatusLabel tone="danger">Damaged</StatusLabel>;
  }

  if (overdue) {
    return <StatusLabel tone="danger">Overdue</StatusLabel>;
  }

  return <StatusLabel>Active</StatusLabel>;
}
