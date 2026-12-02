import "dotenv/config";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";

async function main() {
  const email = env.BOOTSTRAP_ADMIN_EMAIL;
  const password = env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log(
      "Bootstrap admin skipped: set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to create one.",
    );
    return;
  }

  const [existing] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, email.toLowerCase()))
    .limit(1);

  if (existing) {
    console.log(
      existing.role === "admin"
        ? `Bootstrap admin already exists: ${email}`
        : `A user already exists with ${email}, but it is not an admin. Leaving it unchanged.`,
    );
    return;
  }

  const result = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: env.BOOTSTRAP_ADMIN_NAME,
    },
  });

  await db
    .update(user)
    .set({
      role: "admin",
      emailVerified: true,
      mustChangePassword: false,
    })
    .where(eq(user.id, result.user.id));

  console.log(`Created bootstrap admin: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Bootstrap admin failed", error);
    process.exit(1);
  });
