import "dotenv/config";

import { nextDailyRun } from "@/domain/schedule";
import { sendDueReminders } from "@/server/reminders";

const REMINDER_HOUR = 8;

function sleep(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function run() {
  console.log(
    `Pahinai reminder worker started. Daily run at ${REMINDER_HOUR}:00 Asia/Manila.`,
  );

  while (true) {
    const next = nextDailyRun(new Date(), REMINDER_HOUR);
    console.log(`Next reminder run: ${next.toISOString()}`);
    await sleep(Math.max(0, next.getTime() - Date.now()));

    try {
      const result = await sendDueReminders();
      console.log(
        `Reminders complete: ${result.sent} sent, ${result.skipped} already sent, ${result.failed} failed.`,
      );
    } catch (error) {
      console.error("Reminder run failed", error);
    }
  }
}

run().catch((error) => {
  console.error("Reminder worker stopped", error);
  process.exit(1);
});
