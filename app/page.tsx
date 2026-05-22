import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="site-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/tutors" className="display-title text-xl text-brand">
            Tutoroo
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/login" className="nav-link">
              Sign in
            </Link>
            <Link href="/register" className="btn-primary">
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="section-label mb-3">Bicol University</p>
          <h1 className="display-title text-4xl leading-tight sm:text-5xl">
            Peer tutoring, without the group chat chaos.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-muted">
            Tutoroo is where BU students list subjects they can teach and find
            classmates who need help — organized by course, not buried in
            Facebook threads.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/login" className="btn-primary-lg">
              Get started
            </Link>
            <Link href="/tutors" className="link-brand text-base">
              Browse tutors →
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-3">
          <article className="card-surface p-5">
            <p className="section-label mb-2">01</p>
            <h2 className="display-title text-lg">Search by subject</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Filter tutors by course code or topic — calculus, programming,
              accounting, and more.
            </p>
          </article>
          <article className="card-surface p-5">
            <p className="section-label mb-2">02</p>
            <h2 className="display-title text-lg">Book a session</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Request a time that works for you. Tutors approve and track
              sessions in one place.
            </p>
          </article>
          <article className="card-surface p-5">
            <p className="section-label mb-2">03</p>
            <h2 className="display-title text-lg">Stay on campus</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Built for BU students and tutors — familiar names, real courses,
              no random DMs.
            </p>
          </article>
        </div>
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-ink-muted">
        © {new Date().getFullYear()} Tutoroo · Bicol University
      </footer>
    </div>
  );
}
