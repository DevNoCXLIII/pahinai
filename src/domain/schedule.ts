import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { LIBRARY_TIME_ZONE } from "@/domain/borrowing";

export function nextDailyRun(
  now: Date,
  hour: number,
  timeZone = LIBRARY_TIME_ZONE,
) {
  const local = toZonedTime(now, timeZone);
  const target = new Date(local);
  target.setHours(hour, 0, 0, 0);

  if (target.getTime() <= local.getTime()) {
    target.setDate(target.getDate() + 1);
  }

  return fromZonedTime(target, timeZone);
}
