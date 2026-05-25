import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { verifySession, getDashboardPath } from "@/lib/auth";

export default async function Home() {
  const session = await verifySession();
  const dashboardPath = session ? getDashboardPath(session.role) : "/tutors";

  return (
    <div className="flex min-h-screen flex-col bg-page text-ink transition-colors duration-300">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-50 border-b border-line bg-card/75 backdrop-blur-md transition-all duration-300">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="display-title text-2xl text-brand font-extrabold tracking-tight hover:scale-105 transition-transform">
            Tutoroo
          </Link>
          
          <div className="flex items-center gap-5">
            <ThemeToggle />
            <div className="flex items-center gap-3 text-sm font-semibold">
              {session ? (
                <>
                  <Link href={dashboardPath} className="nav-link px-3 py-2 rounded-lg hover:bg-brand-soft transition-all">
                    Dashboard
                  </Link>
                  <Link href="/tutors" className="btn-primary">
                    Find Tutors
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/login" className="nav-link px-3 py-2 rounded-lg hover:bg-brand-soft transition-all">
                    Sign in
                  </Link>
                  <Link href="/register" className="btn-primary">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12 lg:items-center">
            {/* Left Column: Headline & Action */}
            <div className="space-y-8 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-brand-soft px-3 py-1 text-xs font-semibold text-brand transition-colors">
                <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse"></span>
                Bicol University Peer-to-Peer Platform
              </div>

              <h1 className="display-title text-5xl leading-tight sm:text-6xl lg:text-7xl">
                Master your courses. <br />
                <span className="bg-gradient-to-r from-brand via-[#7ce07b] to-brand bg-clip-text text-transparent">
                  Learn from peers.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                Tutoroo is where BU students list subjects they excel in and find classmates who need academic support. Get direct assistance with real courses, without the group chat clutter.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                {session ? (
                  <>
                    <Link href={dashboardPath} className="btn-primary-lg shadow-lg shadow-brand/20">
                      Go to Dashboard
                    </Link>
                    <Link href="/tutors" className="btn-ghost flex items-center gap-2 group">
                      Browse Tutors 
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transform group-hover:translate-x-1 transition-transform">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/register" className="btn-primary-lg shadow-lg shadow-brand/20">
                      Get started today
                    </Link>
                    <Link href="/login?from=/tutors" className="btn-ghost flex items-center gap-2 group">
                      Browse Tutors 
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transform group-hover:translate-x-1 transition-transform">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                    </Link>
                  </>
                )}
              </div>

              {/* Badges / Micro proof */}
              <div className="flex items-center gap-6 pt-4 text-xs font-semibold text-ink-muted">
                <span className="flex items-center gap-1.5">
                  ✓ Verified BU Student Tutors
                </span>
                <span className="flex items-center gap-1.5">
                  ✓ Flexible Rates (Free/Paid)
                </span>
              </div>
            </div>

            {/* Right Column: Premium Interactive CSS Mock Card */}
            <div className="relative flex items-center justify-center lg:col-span-5">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-brand to-brand-hover opacity-20 blur-2xl animate-pulse-slow"></div>
              
              {/* Main Mock Card */}
              <div className="animate-float relative w-full max-w-sm rounded-2xl border border-line bg-card p-6 shadow-xl transition-all duration-300 hover:border-brand/40">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-[var(--brand-text)] shadow-sm">
                      JL
                    </div>
                    <div>
                      <h4 className="font-bold text-ink">Jerome Lorejo</h4>
                      <p className="text-xs text-ink-muted">BS Computer Science</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-brand-light px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                    Active
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="rounded-lg bg-brand-soft p-3.5 border border-brand-light/40">
                    <span className="text-[10px] font-bold text-brand uppercase tracking-wider">Course Code</span>
                    <h3 className="text-base font-bold text-ink">CS 202 · Web Development II</h3>
                    <p className="mt-1 text-xs text-ink-muted">Tailwind CSS 4, React, Next.js App Router, and Prisma ORM integration.</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-muted border border-line">React</span>
                  <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-muted border border-line">API Design</span>
                  <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-muted border border-line">MySQL</span>
                </div>

                <div className="mt-5 pt-4 border-t border-line/60 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-ink-muted font-medium">Rate / hour</p>
                    <p className="text-base font-bold text-brand">₱150.00</p>
                  </div>
                  <div className="text-right">
                    <p className="text-ink-muted font-medium">Rating</p>
                    <p className="text-base font-bold text-amber-500">★ 4.9 <span className="text-xs text-ink-muted font-medium">(28 reviews)</span></p>
                  </div>
                </div>

                {/* Simulated booking action button */}
                <div className="mt-5">
                  <div className="w-full rounded-xl bg-brand/10 border border-brand-light py-2 text-center text-xs font-bold text-brand hover:bg-brand hover:text-[var(--brand-text)] transition-colors cursor-pointer">
                    Book Tutoring Session
                  </div>
                </div>
              </div>

              {/* Floating Mini Decorative Cards */}
              <div className="absolute -bottom-6 -left-6 hidden sm:block rounded-xl border border-line bg-card/90 backdrop-blur p-3.5 shadow-lg transform -rotate-6 transition-all duration-300 hover:rotate-0 hover:scale-105">
                <p className="text-xs font-bold text-ink">🗓 Availability</p>
                <div className="mt-1.5 flex gap-1">
                  <span className="rounded bg-brand-soft text-[10px] font-bold text-brand px-1 py-0.5">Mon</span>
                  <span className="rounded bg-brand-soft text-[10px] font-bold text-brand px-1 py-0.5">Wed</span>
                  <span className="rounded bg-brand-soft text-[10px] font-bold text-brand px-1 py-0.5">Fri</span>
                </div>
              </div>

              <div className="absolute -top-6 -right-6 hidden sm:block rounded-xl border border-line bg-card/90 backdrop-blur p-3 shadow-lg transform rotate-6 transition-all duration-300 hover:rotate-0 hover:scale-105">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></div>
                  <p className="text-[10px] font-bold text-ink-muted">14 Tutors Online</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Highlight Banner */}
        <section className="border-y border-line bg-card transition-colors duration-300">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4 text-center">
              <div>
                <p className="text-3xl font-extrabold text-brand sm:text-4xl">500+</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-muted">Active Students</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-brand sm:text-4xl">80+</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-muted">Verified Tutors</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-brand sm:text-4xl">98%</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-muted">Satisfaction Rate</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-brand sm:text-4xl">50+</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-muted">BU Courses Offered</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 sm:py-24 px-6">
          <div className="mx-auto max-w-6xl space-y-12">
            <div className="text-center space-y-4 max-w-2xl mx-auto">
              <h2 className="section-label">How it works</h2>
              <h3 className="display-title text-3xl sm:text-4xl">
                Tutoring, built around your university life
              </h3>
              <p className="text-sm sm:text-base text-ink-muted">
                Simplify how you learn and teach. No endless chats, no confusing schedules, no missed details.
              </p>
            </div>

            <div className="grid gap-8 sm:grid-cols-3 pt-6">
              {/* Card 1 */}
              <div className="card-surface p-6 space-y-4 hover:shadow-lg hover:-translate-y-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand border border-brand-light">
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </div>
                <h4 className="display-title text-xl font-bold">1. Find Your Subject</h4>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Search by specific Bicol University course code (e.g., CS 101, ACCT 204) or general topic to find tutors who have already completed the course.
                </p>
              </div>

              {/* Card 2 */}
              <div className="card-surface p-6 space-y-4 hover:shadow-lg hover:-translate-y-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand border border-brand-light">
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </div>
                <h4 className="display-title text-xl font-bold">2. Book in One Click</h4>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Choose a listing, request a tutoring schedule that fits your routine, and wait for confirmation. Tutors approve and organize bookings in their dashboards.
                </p>
              </div>

              {/* Card 3 */}
              <div className="card-surface p-6 space-y-4 hover:shadow-lg hover:-translate-y-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand border border-brand-light">
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </div>
                <h4 className="display-title text-xl font-bold">3. Meet Safe & Secure</h4>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Coordinate directly on campus or via digital links. Rate your peer tutor after the session to build a reliable community feedback rating loop.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 bg-card border-t border-line transition-colors duration-300">
          <div className="mx-auto max-w-6xl px-6 space-y-12">
            <div className="text-center space-y-3">
              <h2 className="section-label">Testimonials</h2>
              <h3 className="display-title text-3xl font-bold">What Bicolano Students Say</h3>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
              <div className="panel-surface p-6 space-y-4 shadow-sm hover:shadow transition-shadow">
                <p className="text-sm italic leading-relaxed text-ink-muted">
                  &ldquo;Struggling with Advanced Calculus was stressful. I booked a session with an senior engineering student who simplified everything in just two hours. Recommended!&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand">
                    AL
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-ink">Aldrin L.</h5>
                    <p className="text-[10px] text-ink-muted">Engineering Student</p>
                  </div>
                </div>
              </div>

              <div className="panel-surface p-6 space-y-4 shadow-sm hover:shadow transition-shadow">
                <p className="text-sm italic leading-relaxed text-ink-muted">
                  &ldquo;Being a tutor on Tutoroo allowed me to pay for my semester project books. The system does all the session tracking so I don't have to manage calendar messages manually.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand">
                    KS
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-ink">Kristine S.</h5>
                    <p className="text-[10px] text-ink-muted">Information Technology Tutor</p>
                  </div>
                </div>
              </div>

              <div className="panel-surface p-6 space-y-4 shadow-sm hover:shadow transition-shadow">
                <p className="text-sm italic leading-relaxed text-ink-muted">
                  &ldquo;I love the search feature. Searching by course code like &apos;CS 102&apos; returns student tutors who already aced the exact same class with the same professors.&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand">
                    RM
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-ink">Roy M.</h5>
                    <p className="text-[10px] text-ink-muted">CS Student</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="py-20 px-6 bg-page relative overflow-hidden border-t border-line transition-colors duration-300">
          <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-br from-brand to-brand-hover p-12 text-center text-[var(--brand-text)] relative overflow-hidden shadow-2xl">
            {/* Background glowing circle decoration */}
            <div className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
            <div className="absolute -left-24 -top-24 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>

            <div className="relative space-y-6 max-w-2xl mx-auto">
              <h3 className="display-title text-4xl text-[var(--brand-text)] sm:text-5xl font-extrabold leading-tight">
                Ready to upgrade your BU learning experience?
              </h3>
              <p className="text-base text-white/90 leading-relaxed font-medium">
                Create your account in minutes. Find class tutors, manage your schedule, and check session analytics instantly.
              </p>
              <div className="pt-4 flex flex-wrap justify-center gap-4">
                <Link href="/register" className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3.5 text-base font-bold text-brand shadow-md hover:bg-slate-50 transition-transform hover:scale-105 active:scale-95">
                  Sign Up as Student
                </Link>
                <Link href="/register" className="inline-flex items-center justify-center rounded-xl bg-brand-light/20 border border-white/40 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-white/10 transition-transform hover:scale-105 active:scale-95">
                  Register as Tutor
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line py-8 text-center text-sm text-ink-muted bg-card transition-colors duration-300">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-medium">© {new Date().getFullYear()} Tutoroo · Bicol University Campus</p>
          <div className="flex gap-4 text-xs font-semibold text-ink-muted">
            <Link href="/tutors" className="hover:text-brand transition-colors">Browse Listings</Link>
            <span>·</span>
            <Link href="/login" className="hover:text-brand transition-colors">Tutor Login</Link>
            <span>·</span>
            <Link href="/register" className="hover:text-brand transition-colors">Join Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

