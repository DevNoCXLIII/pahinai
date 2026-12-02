import { Resend } from "resend";
import { env } from "@/lib/env";

export type EmailKind =
  | "setup_link"
  | "password_reset"
  | "due_soon"
  | "overdue";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html: string;
  kind: EmailKind;
};

export type SendEmailResult =
  | { status: "sent"; id: string | null }
  | { status: "logged" }
  | { status: "failed"; error: string };

export async function sendEmail({
  to,
  subject,
  text,
  html,
  kind,
}: SendEmailInput): Promise<SendEmailResult> {
  if (!env.RESEND_API_KEY) {
    console.info(`[email:${kind}] to=${to} subject=${subject}\n${text}`);
    return { status: "logged" };
  }

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });

    if (error) {
      console.error(`[email:${kind}] failed to=${to}: ${error.message}`);
      return { status: "failed", error: error.message };
    }

    return { status: "sent", id: data?.id ?? null };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown email error";
    console.error(`[email:${kind}] failed to=${to}: ${message}`);
    return { status: "failed", error: message };
  }
}

export function setupLinkEmail(name: string, url: string) {
  return {
    subject: "Set up your Pahinai account",
    text: `Hello ${name},\n\nYour Pahinai account is ready. Use this single-use link to sign in and choose your password:\n\n${url}\n\nThe link expires in 7 days. If you were not expecting this email, you can ignore it.\n\nPahinai Library`,
    html: `<p>Hello ${escapeHtml(name)},</p><p>Your Pahinai account is ready. Use this single-use link to sign in and choose your password:</p><p><a href="${escapeHtml(url)}">Set up your account</a></p><p>The link expires in 7 days. If you were not expecting this email, you can ignore it.</p><p>Pahinai Library</p>`,
  };
}

export function passwordResetEmail(name: string, url: string) {
  return {
    subject: "Reset your Pahinai password",
    text: `Hello ${name},\n\nUse this single-use link to choose a new Pahinai password:\n\n${url}\n\nThe link expires in 1 hour. If you did not request a reset, you can ignore this email.\n\nPahinai Library`,
    html: `<p>Hello ${escapeHtml(name)},</p><p>Use this single-use link to choose a new Pahinai password:</p><p><a href="${escapeHtml(url)}">Reset your password</a></p><p>The link expires in 1 hour. If you did not request a reset, you can ignore this email.</p><p>Pahinai Library</p>`,
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
