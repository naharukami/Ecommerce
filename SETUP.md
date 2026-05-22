# Tutoroo Project Setup Guide

This guide provides comprehensive instructions to set up and run the Tutoroo project on your local machine.

## 🚀 Project Overview

Tutoroo is a peer-to-peer tutoring platform for Bicol University students, built with Next.js 15 (App Router), TypeScript, Tailwind CSS 4, and Prisma ORM with a MariaDB/MySQL database.

## 🛠 Prerequisites

Before you begin, ensure you have the following installed:

*   **Node.js**: v18 or later (LTS recommended)
*   **npm** or **pnpm**: For package management. This project uses `pnpm`.
*   **MariaDB/MySQL**: A running instance of MariaDB or MySQL database.
*   **Git**: For cloning the repository.

## 📦 Getting Started

### 1. Clone the Repository

```bash
git clone <repository_url>
cd adet-final-project
```

### 2. Install Dependencies

Using `pnpm` (recommended):

```bash
pnpm install
```

Or using `npm`:

```bash
npm install
```

### 3. Environment Variables

Create a `.env` file in the root of the project directory based on the `.env.example` (if available, otherwise create it manually). You'll need to configure your database connection string and other environment variables.

```
# .env.example
DATABASE_URL="mysql://user:password@localhost:3306/tutoroo_db"
# NEXTAUTH_SECRET="your_nextauth_secret" # if using NextAuth
```

**Note**: Replace `user`, `password`, `localhost:3306`, and `tutoroo_db` with your actual database credentials and host.

### 4. Database Setup

Tutoroo uses Prisma ORM.

#### 4.1. Configure Prisma Client

After installing dependencies, Prisma Client needs to be generated based on your `schema.prisma`. This is usually done automatically by `postinstall` script, but you can run it manually:

```bash
pnpm db:generate
# or
npm run db:generate
```

#### 4.2. Migrate the Database

Apply the Prisma schema to your database. This will create the necessary tables.

```bash
pnpm db:push
# or
npm run db:push
```

#### 4.3. Seed the Database (Optional)

For development purposes, you can seed your database with initial data:

```bash
pnpm db:seed
# or
npm run db:seed
```

### 5. Run the Development Server

Start the Next.js development server:

```bash
pnpm dev
# or
npm run dev
```

The application will be accessible at `http://localhost:3000`.

### 6. Linting

To run ESLint to check for code quality issues:

```bash
pnpm lint
# or
npm run lint
```

## 📂 Project Structure Highlights

*   `app/`: Next.js App Router for routing and pages.
*   `components/`: Reusable React components.
*   `lib/`: Shared logic, including Prisma client, authentication, and session management.
*   `prisma/`: Prisma schema and seed data.

## 🔑 Authentication

Tutoroo uses custom JWT-based sessions. Key logic resides in `lib/auth.ts`.

## ✅ All Set!

You should now have the Tutoroo project up and running on your local machine.
