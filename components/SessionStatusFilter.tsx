"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SESSION_STATUS_FILTERS } from "@/lib/session-status";

export function SessionStatusFilter({
  basePath = "/sessions",
}: {
  basePath?: string;
}) {
  const searchParams = useSearchParams();
  const current = searchParams.get("status") ?? "all";

  return (
    <div
      className="flex flex-wrap gap-2"
      role="tablist"
      aria-label="Filter sessions by status"
    >
      {SESSION_STATUS_FILTERS.map((filter) => {
        const href =
          filter.value === "all"
            ? basePath
            : `${basePath}?status=${filter.value}`;
        const active = current === filter.value;

        return (
          <Link
            key={filter.value}
            href={href}
            role="tab"
            aria-selected={active}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition-colors ${
              active
                ? "bg-brand text-white"
                : "bg-card text-ink-muted ring-1 ring-inset ring-line hover:text-ink"
            }`}
          >
            {filter.label}
          </Link>
        );
      })}
    </div>
  );
}
