# Tutoroo - Project Context Document

## Project Title
Tutoroo - A Web-Based Peer-to-Peer Tutoring Platform

---

# Project Overview

Tutoroo is a simple web-based platform designed to help students at Bicol University find peer tutors without relying on social media platforms. The system provides a centralized place where students can browse tutor listings by subject or course and connect with available tutors.

The platform focuses on simplicity, usability, and accessibility for students and administrators.

---

# Problem Statement

Students at Bicol University currently use social media platforms to search for tutors. This process is unorganized, difficult to monitor, and lacks a centralized system for managing tutoring services.

Tutoroo aims to provide a dedicated platform where students can easily discover tutors based on subjects or courses while allowing administrators to monitor users and tutoring sessions.

---

# Target Users

## Students
Students can:
- Create an account
- Log in to the platform
- Browse tutor listings
- Search tutors by subject or course
- View tutor details

## Tutors
Tutors can:
- Create an account
- Log in to the platform
- Create tutor listings
- Specify subjects or courses they can teach

## Administrators
Administrators can:
- Monitor registered users
- Monitor tutor listings
- Monitor tutoring sessions

---

# Core Features

## Authentication
- User registration
- User login
- Secure authentication system

## Tutor Listings
- Tutors can create listings
- Listings are categorized by subject/course
- Students can browse available tutors

## Search and Filtering
- Search tutors by subject
- Search tutors by course

## Admin Dashboard
- View users
- View tutor listings
- Monitor tutoring sessions

---

# Technology Stack

## Frontend
- Next.js
- Tailwind CSS

## Backend
- Next.js API routes or separate backend service

## Database
- MySQL

---

# Development Methodology

## Agile Software Development

The project follows Agile Software Development practices:
- Iterative development
- Continuous testing
- Frequent feedback
- Incremental feature delivery

---

# Suggested Pages

## Public Pages
- Landing Page
- Login Page
- Registration Page

## Student Pages
- Dashboard
- Tutor Listings
- Tutor Profile View

## Tutor Pages
- Dashboard
- Create/Edit Tutor Listing

## Admin Pages
- Admin Dashboard
- User Management
- Session Monitoring

---

# Database Design

The system uses a simple relational database structure.

## Main Tables
- users
- tutor_profiles
- tutor_listings
- tutoring_sessions

---

# MySQL Database Dump

```sql
CREATE DATABASE tutoroo_db;
USE tutoroo_db;

-- USERS TABLE
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'tutor', 'admin') NOT NULL DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TUTOR PROFILES TABLE
CREATE TABLE tutor_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    bio TEXT,
    course VARCHAR(100),
    year_level VARCHAR(50),
    availability VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_tutor_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);

-- TUTOR LISTINGS TABLE
CREATE TABLE tutor_listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tutor_id INT NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    course_code VARCHAR(50),
    description TEXT,
    rate_per_hour DECIMAL(10,2),
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_listing_tutor
    FOREIGN KEY (tutor_id)
    REFERENCES users(id)
    ON DELETE CASCADE
);

-- TUTORING SESSIONS TABLE
CREATE TABLE tutoring_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    tutor_id INT NOT NULL,
    listing_id INT NOT NULL,
    session_date DATE,
    session_time TIME,
    status ENUM('pending', 'approved', 'completed', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_session_student
    FOREIGN KEY (student_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    CONSTRAINT fk_session_tutor
    FOREIGN KEY (tutor_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    CONSTRAINT fk_session_listing
    FOREIGN KEY (listing_id)
    REFERENCES tutor_listings(id)
    ON DELETE CASCADE
);
```

---

# Simple System Flow

1. User registers an account
2. User logs in
3. Tutors create tutor listings
4. Students browse tutor listings
5. Students request tutoring sessions
6. Admin monitors users and sessions

---

# UI/UX Direction

The platform should:
- Be simple and easy to navigate
- Use a clean modern interface
- Be responsive on desktop and mobile
- Focus on usability instead of complex features

---

# Project Goal

The goal of Tutoroo is to provide Bicol University students with a centralized and organized peer tutoring platform that improves accessibility and management of tutoring services.