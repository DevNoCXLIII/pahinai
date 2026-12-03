"use client";

import { useActionState } from "react";
import { returnAction } from "@/app/actions/staff";
import { CirculationCopyLookup } from "@/components/staff/circulation-lookup";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";

export function ReturnForm() {
  const [state, formAction, pending] = useActionState(returnAction, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}

      <CirculationCopyLookup mode="return" />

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
