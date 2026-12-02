"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    {},
  );

  if (state.notice) {
    return (
      <div className="space-y-5">
        <FormMessage tone="notice">{state.notice}</FormMessage>
        <p className="text-sm leading-6 text-muted">
          In development, the reset link is printed in the terminal running the
          app.
        </p>
        <Link
          href="/login"
          className="inline-block text-sm text-accent underline decoration-line underline-offset-4"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Email address"
        htmlFor="email"
        hint="Use the email address the library has on file."
      >
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          aria-describedby="email-hint"
          required
        />
      </Field>

      <div className="flex items-center justify-between gap-4 pt-1">
        <Button type="submit" disabled={pending} className="min-w-36">
          {pending ? "Sending…" : "Send reset link"}
        </Button>
        <Link
          href="/login"
          className="text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink"
        >
          Back to sign in
        </Link>
      </div>
    </form>
  );
}
