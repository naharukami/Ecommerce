"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type SortLinkProps = {
  label: string;
  field: string;
};

const getHref = (
  pathname: string,
  currentSearchParams: URLSearchParams,
  newParams: Record<string, string | null>,
) => {
  const params = new URLSearchParams(currentSearchParams.toString());

  Object.entries(newParams).forEach(([key, value]) => {
    if (value === null) params.delete(key);
    else params.set(key, value);
  });

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
};

export function SortLink({ label, field }: SortLinkProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sort = searchParams.get("sort");

  const isAsc = sort === `${field}_asc`;
  const isDesc = sort === `${field}_desc` || (!sort && (field === 'date' || field === 'created'));
  
  let nextSort = `${field}_asc`;
  if (isAsc) nextSort = `${field}_desc`;
  else if (isDesc) nextSort = `${field}_asc`;

  return (
    <Link 
      href={getHref(pathname, searchParams, { sort: nextSort })}
      className="group inline-flex items-center gap-1.5 hover:text-brand transition-colors"
    >
      {label}
      <svg 
        width="10" 
        height="10" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="4" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        className={`transition-all duration-200 ${
          isAsc ? "text-brand" : 
          isDesc ? "text-brand rotate-180" : 
          "text-ink-muted/20 group-hover:text-ink-muted/50"
        }`}
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </Link>
  );
}
