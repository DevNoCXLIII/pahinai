import { eq } from "drizzle-orm";
import { db } from "@/db";
import { emailLog, user } from "@/db/schema";
import type { EmailKind, SendEmailResult } from "@/lib/email";

type LogEmailInput = {
  email: string;
  kind: EmailKind;
  subject: string;
  result: SendEmailResult;
  url?: string;
  dedupeKey?: string;
};

export async function logEmailDelivery({
  email,
  kind,
  subject,
  result,
  url,
  dedupeKey,
}: LogEmailInput) {
  try {
    const [target] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email.toLowerCase()))
      .limit(1);

    await db.insert(emailLog).values({
      userId: target?.id ?? null,
      kind,
      recipient: email,
      subject,
      status: result.status,
      providerId: result.status === "sent" ? result.id : null,
      url: url ?? null,
      dedupeKey: dedupeKey ?? null,
      error: result.status === "failed" ? result.error : null,
    });
  } catch (error) {
    console.error("Failed to record email delivery", error);
  }
}
