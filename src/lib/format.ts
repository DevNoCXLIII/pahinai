import { formatInTimeZone } from "date-fns-tz";
import { LIBRARY_TIME_ZONE } from "@/domain/borrowing";

export function formatDateTime(date: Date | string | null | undefined) {
  if (!date) {
    return "—";
  }

  return formatInTimeZone(
    new Date(date),
    LIBRARY_TIME_ZONE,
    "d MMM yyyy, h:mm a",
  );
}

export function formatDate(date: Date | string | null | undefined) {
  if (!date) {
    return "—";
  }

  return formatInTimeZone(new Date(date), LIBRARY_TIME_ZONE, "d MMM yyyy");
}
