"use client";

import { useActionState } from "react";
import { resolveLoanAction } from "@/app/actions/staff";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function ResolutionForm({ loanId }: { loanId: string }) {
  const [state, formAction, pending] = useActionState(resolveLoanAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="loanId" value={loanId} />

      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Outcome"
        htmlFor="outcome"
        hint="Returned copies go back on the shelf; withdrawn copies leave circulation."
      >
        <Select id="outcome" name="outcome" defaultValue="returned">
          <option value="returned">Returned to the shelf</option>
          <option value="withdrawn">Withdrawn from circulation</option>
        </Select>
      </Field>

      <Field
        label="Resolution note"
        htmlFor="note"
        hint="Required. Record what happened, for example a replacement or a waived case."
      >
        <Textarea id="note" name="note" rows={3} required />
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Resolving…" : "Resolve case"}
      </Button>
    </form>
  );
}
