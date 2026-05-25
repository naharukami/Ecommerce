"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLinkProps = {
  href: string;
  children: React.ReactNode;
  exact?: boolean;
  badge?: number;
};

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLink({ href, children, exact, badge }: NavLinkProps) {
  const pathname = usePathname();
  const active = isActive(pathname, href, exact);
  const showBadge = badge !== undefined && badge > 0;

  return (
    <Link
      href={href}
      className={`${active ? "nav-link-active" : "nav-link"} relative inline-flex items-center gap-1.5`}
      aria-current={active ? "page" : undefined}
    >
      {children}
      {showBadge && (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      )}
    </Link>
  );
}
