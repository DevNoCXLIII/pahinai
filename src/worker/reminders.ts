import "dotenv/config";

import { sendDueReminders } from "@/server/reminders";

const result = await sendDueReminders();
console.log(
  `Reminders complete: ${result.sent} sent, ${result.skipped} already sent, ${result.failed} failed.`,
);
process.exit(result.failed > 0 ? 1 : 0);
