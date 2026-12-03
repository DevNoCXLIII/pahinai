"use client";

import { useActionState, useState } from "react";
import { checkoutAction } from "@/app/actions/staff";
import {
  CirculationCopyLookup,
  CirculationStudentLookup,
} from "@/components/staff/circulation-lookup";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function CheckoutForm({
  defaultDueDate,
  earliestDueDate,
}: {
  defaultDueDate: string;
  earliestDueDate: string;
}) {
  const [state, formAction, pending] = useActionState(checkoutAction, {});
  const [dueDate, setDueDate] = useState(defaultDueDate);

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <CirculationCopyLookup mode="checkout" />
      <CirculationStudentLookup />

      <Field
        label="Due date"
        htmlFor="dueDate"
        hint="Defaults to five working days after checkout. Saturdays and Sundays are skipped."
        error={state.dueDateError}
      >
        <Input
          id="dueDate"
          name="dueDate"
          type="date"
          required
          min={earliestDueDate}
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          aria-invalid={Boolean(state.dueDateError)}
          aria-describedby={
            state.dueDateError ? "dueDate-error" : "dueDate-hint"
          }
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
