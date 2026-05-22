import Link from "next/link";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { NavLink } from "@/components/NavLink";
import { UserAvatar } from "@/components/UserAvatar";

export async function AppNav() {
  const session = await getSession();
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";
  const isAdminPage = pathname.startsWith("/admin");

  return (
    <header className="site-header sticky top-0 z-10">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        {isAdminPage ? (
          <span className="display-title text-xl text-brand">Tutoroo</span>
        ) : (
          <Link href="/tutors" className="display-title text-xl text-brand">
            Tutoroo
          </Link>
        )}

        <div className="flex items-center gap-5 text-sm font-medium">
          {session ? (
            <>
              {session.role === "student" && (
                <>
                  <NavLink href="/tutors">Find Tutors</NavLink>
                  <NavLink href="/sessions">My Sessions</NavLink>

                </>
              )}
              {session.role === "tutor" && (
                <>
                  <NavLink href="/tutor/dashboard">Dashboard</NavLink>
                  <NavLink href="/tutor/listings">My Listings</NavLink>
                  <NavLink href="/tutor/sessions">Sessions</NavLink>
                  <NavLink href="/tutor/listings/new">New Listing</NavLink>

                </>
              )}
              {session.role === "admin" && (
                <>
                  <NavLink href="/admin" exact>
                    Dashboard
                  </NavLink>
                  <NavLink href="/admin/users">Users</NavLink>
                  <NavLink href="/admin/listings">Listings</NavLink>
                  <NavLink href="/admin/sessions">Sessions</NavLink>
                </>
              )}
              <UserAvatar
                name={session.full_name}
                href={
                  session.role === "student"
                    ? "/student/profile"
                    : session.role === "tutor"
                      ? "/tutor/profile"
                      : "/admin/profile"
                }
              />
            </>
          ) : (
            <>
              <NavLink href="/login">Sign in</NavLink>
              <Link href="/register" className="btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
