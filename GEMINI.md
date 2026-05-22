# Gemini work flow
- Step 1 Create a plan first do not touch any files
- Ask permision before editing codebase
- edit codebase
- do not use git 

# Tutoroo — AI Project Guide

This document provides a high-level map of the Tutoroo codebase to help AI agents understand the architecture and locate relevant files quickly.

## 🚀 Project Overview
Tutoroo is a peer-to-peer tutoring platform for Bicol University students. It allows students to find tutors by subject/course and book tutoring sessions.

## 🛠 Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **Database:** MariaDB/MySQL
- **ORM:** Prisma
- **Auth:** Custom JWT-based sessions (see `lib/auth.ts`)
- **pnpm** Package manager
## 📂 Project Structure Map

### 🗺️ Routing & Pages (`app/`)
- `app/page.tsx`: Landing page.
- `app/login/`, `app/register/`: Auth pages.
- `app/(app)/`: Protected routes (wrapped in layout with navigation).
  - `admin/`: Administrator dashboard.
  - `tutor/dashboard/`: Tutor's main view.
  - `tutor/listings/`: Manage tutor listings.
  - `tutors/`: Student's view to browse tutors.
  - `student/profile/`: Student's own profile.
  - `sessions/`: Tutoring session management for both students and tutors.
- `app/api/`: Backend API routes (Auth, Listings, Sessions, Profiles).

### 🧩 Components (`components/`)
- `AppNav.tsx`: Main navigation bar.
- `ListingForm.tsx`: Shared form for creating/editing tutor listings.
- `SessionRequestForm.tsx`: Form for students to book a session.
- `profile/`: Student and Tutor profile views and editors.
- `tutor/`: Tutor-specific components.

### 📚 Shared Logic (`lib/`)
- `lib/prisma.ts`: Prisma client singleton.
- `lib/auth.ts`: Session management (JWT create/parse, getSession).
- `lib/session-status.ts`: Helpers for tutoring session statuses.
- `lib/profile.ts`: Profile management utilities.

### 🗄️ Database (`prisma/`)
- `schema.prisma`: Source of truth for database models.
- `seed.ts`: Seed data for development.

## 🔑 Key Patterns & Conventions

### 1. Authentication
- Sessions are stored in a `session_token` cookie.
- Use `lib/auth.ts` -> `getSession()` in Server Components/Actions.
- API routes use `lib/api-auth.ts` (implied helper).

### 2. Data Fetching
- **Server Components:** Fetch data directly via Prisma in `page.tsx` or `layout.tsx`.
- **Client Components:** Used for interactive forms and filters.
- **Server Actions:** Used for mutations (check `components/` for action usage).

### 3. Database Schema
- `users`: Core user accounts (Student, Tutor, Admin).
- `student_profiles`, `tutor_profiles`: Role-specific metadata.
- `tutor_listings`: Subjects/courses offered by tutors.
- `tutoring_sessions`: Bookings between students and tutors.

## 🛠 Common Tasks: Where to Edit?

| Task | Location |
| :--- | :--- |
| **Change UI Layout** | `app/layout.tsx` or `app/(app)/layout.tsx` |
| **Add a new API endpoint** | `app/api/[resource]/route.ts` |
| **Update Database Schema** | `prisma/schema.prisma` |
| **Modify Navigation** | `components/AppNav.tsx` |
| **Fix Auth Logic** | `lib/auth.ts` |
| **Update Global Styles** | `app/globals.css` |

## 🧪 Development Commands
- `npm run dev`: Start development server.
- `npm run db:push`: Sync Prisma schema to DB.
- `npm run db:seed`: Seed the database.
- `npm run lint`: Run ESLint.
