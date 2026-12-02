import Image from "next/image";
import { cn } from "@/lib/utils";

export function BookCover({
  title,
  coverUrl,
  className,
  priority = false,
}: {
  title: string;
  coverUrl: string | null | undefined;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] overflow-hidden border border-line bg-surface",
        className,
      )}
    >
      {coverUrl ? (
        <Image
          src={coverUrl}
          alt={`Cover of ${title}`}
          fill
          priority={priority}
          sizes="(max-width: 768px) 40vw, 220px"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full flex-col justify-between p-3">
          <span className="font-display text-base leading-tight text-ink">
            {title}
          </span>
          <span className="text-[9px] uppercase tracking-[0.14em] text-muted">
            Pahinai
          </span>
        </div>
      )}
    </div>
  );
}
