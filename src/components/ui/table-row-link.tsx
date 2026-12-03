import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./table-row-link.css";

export function TableRowLink({
  children,
  className,
  href,
}: {
  children: ReactNode;
  className: string;
  href: string;
}) {
  return (
    <Link className={cn("table-row-link", className)} href={href}>
      {children}
    </Link>
  );
}
