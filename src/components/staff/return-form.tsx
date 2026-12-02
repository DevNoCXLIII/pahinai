"use client";

import { useActionState } from "react";
import { returnAction } from "@/app/actions/staff";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";

export function ReturnForm() {
  const [state, formAction, pending] = useActionState(returnAction, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <Field
        label="Copy code"
        htmlFor="returnCopyCode"
        hint="Scan the copy label. The active loan closes and the copy returns to the shelf."
      >
        <Input
          id="returnCopyCode"
          name="copyCode"
          className="scanner-input"
          autoComplete="off"
          aria-describedby="returnCopyCode-hint"
          required
        />
      </Field>

      <Button
        type="submit"
        variant="secondary"
        disabled={pending}
        className="w-full"
      >
        {pending ? "Returning…" : "Return copy"}
      </Button>
    </form>
  );
}
