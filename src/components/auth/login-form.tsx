"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Student number or email"
        htmlFor="identifier"
        hint="Students use their student number. Staff use their email."
      >
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="identifier-hint"
          required
        />
      </Field>

      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      <div className="flex items-center justify-between gap-4 pt-1">
        <Button type="submit" disabled={pending} className="min-w-28">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
        <Link
          href="/forgot-password"
          className="text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink"
        >
          Forgot password?
        </Link>
      </div>
    </form>
  );
}
