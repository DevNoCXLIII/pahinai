"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
};

export function NavLinks({
  items,
  mobileTabs = false,
}: {
  items: NavItem[];
  mobileTabs?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-2",
        mobileTabs &&
          "max-md:col-span-full max-md:row-start-2 max-md:grid max-md:auto-cols-fr max-md:grid-flow-col max-md:gap-0 max-md:border-t",
      )}
    >
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 pb-0.5 text-sm transition-colors",
              mobileTabs &&
                "max-md:flex max-md:min-h-11 max-md:items-center max-md:justify-center max-md:pb-0 max-md:font-medium",
              active
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-ink",
              mobileTabs &&
                (active
                  ? "max-md:border-accent!"
                  : "max-md:border-transparent!"),
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
