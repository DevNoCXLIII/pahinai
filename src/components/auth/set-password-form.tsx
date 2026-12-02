"use client";

import { useActionState } from "react";
import { setPasswordAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function SetPasswordForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState(setPasswordAction, {});

  return (
    <form action={formAction} className="space-y-5">
      <p className="text-sm leading-6 text-muted">
        Welcome, {name}. Choose a password before continuing.
      </p>

      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field label="Password" htmlFor="password" hint="At least 10 characters.">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          aria-describedby="password-hint"
          required
        />
      </Field>

      <Field label="Confirm password" htmlFor="confirmation">
        <Input
          id="confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </Field>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Set password"}
      </Button>
    </form>
  );
}
