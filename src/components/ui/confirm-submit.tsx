"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

export function ConfirmSubmit({
  label,
  confirmLabel,
  warning,
}: {
  label: string;
  confirmLabel: string;
  warning: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="danger"
        size="sm"
        onClick={() => setConfirming(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="max-w-sm text-xs leading-5 text-danger">{warning}</p>
      <div className="flex items-center gap-2">
        <SubmitButton variant="danger" size="sm">
          {confirmLabel}
        </SubmitButton>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirming(false)}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
