"use client";

import { useActionState } from "react";
import { checkoutAction } from "@/app/actions/staff";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function CheckoutForm() {
  const [state, formAction, pending] = useActionState(checkoutAction, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Copy code"
        htmlFor="copyCode"
        hint="Scan the label or type the code, for example PAH-000001."
      >
        <Input
          id="copyCode"
          name="copyCode"
          className="scanner-input"
          autoComplete="off"
          autoFocus
          aria-describedby="copyCode-hint"
          required
        />
      </Field>

      <Field
        label="Student number"
        htmlFor="studentNumber"
        hint="Scan or type the student number."
      >
        <Input
          id="studentNumber"
          name="studentNumber"
          className="scanner-input"
          autoComplete="off"
          aria-describedby="studentNumber-hint"
          required
        />
      </Field>

      <details className="border-t border-line pt-4">
        <summary className="cursor-pointer text-xs text-muted">
          Override the three-book limit
        </summary>
        <div className="mt-3">
          <Field
            label="Override reason"
            htmlFor="overrideReason"
            hint="Recorded on the loan. It does not bypass overdue or unresolved blocks."
          >
            <Input
              id="overrideReason"
              name="overrideReason"
              aria-describedby="overrideReason-hint"
            />
          </Field>
        </div>
      </details>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Checking out…" : "Check out"}
      </Button>
    </form>
  );
}
