"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { RegisterSchema } from "@/lib/validators/auth";
import { z } from "zod";

type FormErrors = {
  [K in keyof z.infer<typeof RegisterSchema>]?: string[];
};

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [formErrors, setFormErrors] = useState({} as FormErrors);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setFormErrors({});

    const formData = {
      full_name: fullName,
      email,
      password,
      role,
    };

    const validation = RegisterSchema.safeParse(formData);

    if (!validation.success) {
      setFormErrors(validation.error.flatten().fieldErrors);
      return;
    }

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data), // Use validated data
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        router.push("/login");
      } else {
        if (data.errors) {
          setFormErrors(data.errors);
        } else {
          setMessage(data.message || "Registration failed");
        }
      }
    } catch (error) {
      console.error("Registration error:", error);
      setMessage("An unexpected error occurred.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="card-surface w-full max-w-md p-8">
        <div className="text-center">
          <Link href="/tutors" className="display-title text-2xl text-brand">
            Tutoroo
          </Link>
          <h2 className="mt-4 display-title text-xl">Create account</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Join as a student or list yourself as a tutor.
          </p>
          {message && (
            <p
              className={`mt-4 text-sm ${
                message.includes("failed") || message.includes("error")
                  ? "text-red-600"
                  : "text-brand"
              }`}
            >
              {message}
            </p>
          )}
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="fullName" className="section-label">
              Full name
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field mt-1.5"
            />
            {formErrors.full_name && (
              <p className="mt-1 text-sm text-red-600">
                {formErrors.full_name[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="section-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1.5"
            />
            {formErrors.email && (
              <p className="mt-1 text-sm text-red-600">
                {formErrors.email[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="section-label">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted hover:text-brand"
              >
                {showPassword ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="size-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                )}
              </button>
            </div>
            {formErrors.password && (
              <p className="mt-1 text-sm text-red-600">
                {formErrors.password[0]}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="role" className="section-label">
              Register as
            </label>
            <select
              id="role"
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="input-field mt-1.5"
            >
              <option value="student">Student</option>
              <option value="tutor">Tutor</option>
            </select>
            {formErrors.role && (
              <p className="mt-1 text-sm text-red-600">
                {formErrors.role[0]}
              </p>
            )}
          </div>

          <button type="submit" className="btn-primary w-full py-2.5">
            Create account
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href="/login" className="link-brand">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
