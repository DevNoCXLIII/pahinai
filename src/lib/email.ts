import { formatInTimeZone } from "date-fns-tz";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { LIBRARY_TIME_ZONE } from "@/domain/borrowing";
import { env } from "@/lib/env";

let smtpTransport: Transporter | null = null;

function getSmtpTransport() {
  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth:
        env.SMTP_USER && env.SMTP_PASS
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
    });
  }

  return smtpTransport;
}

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
  if (env.SMTP_HOST) {
    try {
      const info = await getSmtpTransport().sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        text,
        html,
      });
      console.info(
        `[email:${kind}] sent via SMTP to=${to} id=${info.messageId ?? "mailpit"}`,
      );
      return { status: "sent", id: info.messageId ?? null };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown SMTP error";
      console.error(`[email:${kind}] SMTP failed to=${to}: ${message}`);
      return { status: "failed", error: message };
    }
  }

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

export function reminderEmail({
  kind,
  name,
  bookTitle,
  copyCode,
  dueAt,
}: {
  kind: "due_soon" | "overdue";
  name: string;
  bookTitle: string;
  copyCode: string;
  dueAt: Date;
}) {
  const due = formatInTimeZone(dueAt, LIBRARY_TIME_ZONE, "d MMM yyyy, h:mm a");
  const subject =
    kind === "due_soon" ? `Due soon: ${bookTitle}` : `Overdue: ${bookTitle}`;
  const opening =
    kind === "due_soon"
      ? `The copy you borrowed is due on ${due}.`
      : `The copy you borrowed was due on ${due}.`;
  const action =
    kind === "due_soon"
      ? "Return it to the circulation desk by the due date."
      : "Return it as soon as possible. Overdue loans block new borrowing.";

  return {
    subject,
    text: `Hello ${name},\n\n${opening}\n\n${bookTitle}\nCopy: ${copyCode}\n\n${action}\n\nPahinai Library`,
    html: `<p>Hello ${escapeHtml(name)},</p><p>${escapeHtml(opening)}</p><p><strong>${escapeHtml(bookTitle)}</strong><br />Copy: ${escapeHtml(copyCode)}</p><p>${escapeHtml(action)}</p><p>Pahinai Library</p>`,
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
