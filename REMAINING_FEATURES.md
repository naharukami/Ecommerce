# 🗺️ Tutoroo — Remaining Features Roadmap

This document outlines the core functional requirements from the **Tutoroo** Software Requirements Specification (SRS) that are not yet implemented, along with technical recommendations for their database design, API routing, and user interface.

---

## 1. Bookmarks & Favorites System (FR-11)
**Description:** Allows students to save preferred course listings and tutor profiles to a personalized list for quick access.

### 🗄️ Suggested Database Schema
Add a `favorites` table to link users (students) to tutor listings:
```prisma
model favorites {
  id         Int      @id @default(autoincrement())
  student_id Int
  listing_id Int
  created_at DateTime @default(now()) @db.Timestamp(0)

  student users          @relation(fields: [student_id], references: [id], onDelete: Cascade)
  listing tutor_listings @relation(fields: [listing_id], references: [id], onDelete: Cascade)

  @@unique([student_id, listing_id])
  @@map("favorites")
}
```

### 🛣️ API Endpoints
* `POST /api/favorites` — Save a listing as favorite (requires `student` role).
* `DELETE /api/favorites/[id]` — Remove a listing from favorites.
* `GET /api/favorites` — List all favorited listings for the authenticated student.

### 🎨 User Interface Changes
* **Tutor Browse Page:** Add a small heart/bookmark icon on the listing cards to toggle favorite status.
* **Student Dashboard:** Add a "Favorites" tab or section showing all saved listings.

---

## 2. Misconduct Reporting System (FR-12)
**Description:** Provides an interface for students and tutors to report other accounts for inappropriate behavior, violation of platform terms, or issues during sessions.

### 🗄️ Suggested Database Schema
Add a `reports` table to store misconduct reports:
```prisma
model reports {
  id          Int          @id @default(autoincrement())
  reporter_id Int
  reported_id Int
  reason      String       @db.VarChar(150)
  details     String       @db.Text
  status      ReportStatus @default(pending)
  created_at  DateTime     @default(now()) @db.Timestamp(0)

  reporter users @relation("reporter", fields: [reporter_id], references: [id], onDelete: Cascade)
  reported users @relation("reported", fields: [reported_id], references: [id], onDelete: Cascade)

  @@map("reports")
}

enum ReportStatus {
  pending
  reviewed
  resolved
}
```

### 🛣️ API Endpoints
* `POST /api/reports` — Submit a misconduct report (requires authenticated student/tutor).
* `GET /api/admin/reports` — Fetch all reports for administrative review (requires `admin` role).
* `PATCH /api/admin/reports/[id]` — Update report status (e.g. mark as resolved, ban reported user).

### 🎨 User Interface Changes
* **Tutor/Student Profiles:** Add a "Report User" button opening a modal with a report form.
* **Session Details Page:** Add a report link for active/past sessions to submit session-specific complaints.
* **Admin Dashboard:** Add a "Reports" tab listing pending complaints with moderation action buttons (Warn, Suspend, Dismiss).

---

## 3. Session Ratings & Reviews (Optional Extension) — ✅ FULLY IMPLEMENTED
**Description:** Allows students to leave ratings (1 to 5 stars) and text reviews for completed tutoring sessions to help maintain service quality.

### 🗄️ Database Schema
Add a `reviews` table linked to completed sessions:
```prisma
model reviews {
  id         Int      @id @default(autoincrement())
  session_id Int      @unique
  rating     Int      @db.TinyInt
  comment    String?  @db.Text
  created_at DateTime @default(now()) @db.Timestamp(0)

  session tutoring_sessions @relation(fields: [session_id], references: [id], onDelete: Cascade)

  @@map("reviews")
}
```

### 🛣️ API Endpoints
* `POST /api/reviews` — Submit review for a completed session (requires student owner verification).
* `GET /api/tutors/[id]/reviews` — Retrieve all reviews and average rating score for a tutor.

### 🎨 User Interface Changes
* **Tutor Profile:** Show overall rating (e.g., ⭐ 4.8) and display review cards under their profile details.
* **Interactive Sorting & Filtering (NEW):** Highly responsive client-side interface inside public tutor profiles allowing students and tutors to search reviews, select individual star ratings or click visual breakdown progress bars to filter reviews, and sort by *Newest first*, *Oldest first*, *Highest rating*, and *Lowest rating*.
* **Tutor Profile Ratings Integration (NEW):** Integrated rating summary statistics (`⭐ [average] ([count] reviews)`) directly next to the "Tutor" role badge in the tutor's own profile page (`/tutor/profile`), complete with a **"View public profile →"** shortcut link for instant review testing.
* **AppNav Navigation Flow (NEW):** Handled role-specific brand link redirection: clicking the brand "Tutoroo" logo dynamically routes tutors to `/tutor/dashboard` and admins to `/admin`, streamlining platform navigation.
* **Sessions List:** For sessions with `completed` status, render a "Leave Review" button if not already reviewed.

---

## 4. In-App Notifications & Alerting (Optional Extension) — ✅ FULLY IMPLEMENTED
**Description:** Notifies users in real-time or via a status inbox of critical actions (e.g. session request approved, session cancelled, profile verified).

### 🗄️ Suggested Database Schema
```prisma
model notifications {
  id         Int      @id @default(autoincrement())
  user_id    Int
  title      String   @db.VarChar(100)
  message    String   @db.Text
  is_read    Boolean  @default(false)
  created_at DateTime @default(now()) @db.Timestamp(0)

  user users @relation(fields: [user_id], references: [id], onDelete: Cascade)

  @@map("notifications")
}
```

### 🎨 User Interface Changes
* **Navigation Bar:** Add a bell icon with an unread count badge. Clicking shows a dropdown of recent notifications.
