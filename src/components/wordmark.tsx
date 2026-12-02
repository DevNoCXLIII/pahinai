import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[1.65rem] leading-none tracking-[-0.03em] text-ink",
        className,
      )}
    >
      Pahinai<span className="text-accent">.</span>
    </span>
  );
}
