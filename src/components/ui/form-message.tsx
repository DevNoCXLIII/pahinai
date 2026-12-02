import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FormMessageProps = {
  tone?: "error" | "success" | "notice";
  children: ReactNode;
  className?: string;
};

export function FormMessage({
  tone = "error",
  children,
  className,
}: FormMessageProps) {
  const toneClass =
    tone === "error"
      ? "border-danger/40 text-danger"
      : tone === "success"
        ? "border-success/40 text-success"
        : "border-line text-muted";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "border-l-2 bg-surface px-3 py-2 text-sm leading-6",
        toneClass,
        className,
      )}
    >
      {children}
    </div>
  );
}
