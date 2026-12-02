import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin, magicLink, username } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { passwordResetEmail, sendEmail, setupLinkEmail } from "@/lib/email";
import { logEmailDelivery } from "@/lib/email-log";
import { env } from "@/lib/env";
import { ac, adminRole, librarianRole, studentRole } from "@/lib/permissions";

export const auth = betterAuth({
  appName: "Pahinai",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_URL],
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      const email = passwordResetEmail(user.name, url);
      const result = await sendEmail({
        to: user.email,
        kind: "password_reset",
        ...email,
      });
      await logEmailDelivery({
        email: user.email,
        kind: "password_reset",
        subject: email.subject,
        result,
        url,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  user: {
    additionalFields: {
      mustChangePassword: {
        type: "boolean",
        defaultValue: true,
        input: false,
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 32,
      usernameValidator: (value) => /^[a-zA-Z0-9._-]+$/.test(value),
    }),
    admin({
      ac,
      roles: {
        admin: adminRole,
        librarian: librarianRole,
        student: studentRole,
      },
      defaultRole: "student",
      adminRoles: ["admin"],
      bannedUserMessage:
        "This account is deactivated. Contact the library administrator.",
    }),
    magicLink({
      expiresIn: 60 * 60 * 24 * 7,
      disableSignUp: true,
      sendMagicLink: async ({ email, url }) => {
        const [target] = await db
          .select({ name: schema.user.name })
          .from(schema.user)
          .where(eq(schema.user.email, email.toLowerCase()))
          .limit(1);

        const emailContent = setupLinkEmail(target?.name ?? "there", url);
        const result = await sendEmail({
          to: email,
          kind: "setup_link",
          ...emailContent,
        });
        await logEmailDelivery({
          email,
          kind: "setup_link",
          subject: emailContent.subject,
          result,
          url,
        });
      },
    }),
    nextCookies(),
  ],
});
