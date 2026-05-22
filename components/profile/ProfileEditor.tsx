"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/LogoutButton";
import { displayValue, getInitials } from "@/lib/profile";

export type ProfileFieldKey =
  | "full_name"
  | "bio"
  | "course"
  | "year_level"
  | "availability";

export type ProfileValues = {
  full_name: string;
  email: string;
  bio: string;
  course: string;
  year_level: string;
  availability?: string;
};

type FieldDef = {
  key: ProfileFieldKey;
  label: string;
  type: "text" | "textarea";
};

type ProfileEditorProps = {
  title: string;
  subtitle: string;
  roleLabel: string;
  saveUrl: string;
  initial: ProfileValues;
  fields: FieldDef[];
};

const inputClass = "input-field";

export function ProfileEditor({
  title,
  subtitle,
  roleLabel,
  saveUrl,
  initial,
  fields,
}: ProfileEditorProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState<ProfileValues>(initial);
  const [savedValues, setSavedValues] = useState<ProfileValues>(initial);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const startEditing = () => {
    setValues(savedValues);
    setMessage("");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setValues(savedValues);
    setMessage("");
    setIsEditing(false);
  };

  const updateField = (key: ProfileFieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const payload: Record<string, string> = {
      full_name: values.full_name,
      bio: values.bio,
      course: values.course,
      year_level: values.year_level,
    };

    if (values.availability !== undefined) {
      payload.availability = values.availability;
    }

    try {
      const response = await fetch(saveUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to save profile");
        return;
      }

      const next: ProfileValues = {
        full_name: data.user?.full_name ?? values.full_name,
        email: data.user?.email ?? values.email,
        bio: data.profile?.bio ?? "",
        course: data.profile?.course ?? "",
        year_level: data.profile?.year_level ?? "",
        ...(values.availability !== undefined
          ? { availability: data.profile?.availability ?? "" }
          : {}),
      };

      setSavedValues(next);
      setValues(next);
      setIsEditing(false);
      setMessage("Profile saved successfully.");
      router.refresh();
    } catch {
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const detailsTitle =
    roleLabel === "Tutor" ? "Tutoring details" : "Academic details";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="card-surface flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
            {getInitials(isEditing ? values.full_name : savedValues.full_name)}
          </div>
          <div>
            <h1 className="display-title text-3xl">{title}</h1>
            <p className="mt-1 text-ink-muted">{subtitle}</p>
            <span className="badge-brand mt-2">{roleLabel}</span>
          </div>
        </div>

        {!isEditing ? (
          <button type="button" onClick={startEditing} className="btn-primary">
            Edit profile
          </button>
        ) : (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Editing
          </span>
        )}
      </section>

      {message && (
        <p
          className={`card-surface px-4 py-3 text-sm ${
            message.includes("success")
              ? "text-brand"
              : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <ProfileSection title="Account information">
          <ProfileRow
            label="Full name"
            isEditing={isEditing}
            rawValue={isEditing ? values.full_name : savedValues.full_name}
            onChange={(v) => updateField("full_name", v)}
            required
          />
          <ProfileRow
            label="Email"
            isEditing={false}
            rawValue={savedValues.email}
            readOnlyNote="Email cannot be changed"
          />
        </ProfileSection>

        <ProfileSection title={detailsTitle}>
          {fields.map((field) => (
            <ProfileRow
              key={field.key}
              label={field.label}
              isEditing={isEditing}
              rawValue={
                isEditing
                  ? (values[field.key as keyof ProfileValues] as string) ?? ""
                  : (savedValues[field.key as keyof ProfileValues] as string) ??
                    ""
              }
              type={field.type}
              onChange={(v) => updateField(field.key, v)}
              placeholder={
                field.type === "textarea"
                  ? "Add a short description…"
                  : undefined
              }
            />
          ))}
        </ProfileSection>

        {isEditing && (
          <div className="card-surface flex flex-wrap gap-3 p-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-5 py-2.5 disabled:opacity-50"
            >
              {loading ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              disabled={loading}
              className="btn-ghost px-5 py-2.5 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        )}
      </form>

      <section className="card-surface p-5">
        <LogoutButton />
      </section>
    </div>
  );
}

function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card-surface overflow-hidden">
      <div className="profile-card-header px-5 py-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
      </div>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

function ProfileRow({
  label,
  isEditing,
  rawValue,
  onChange,
  type = "text",
  required,
  readOnlyNote,
  placeholder,
}: {
  label: string;
  isEditing: boolean;
  rawValue: string;
  onChange?: (value: string) => void;
  type?: "text" | "textarea";
  required?: boolean;
  readOnlyNote?: string;
  placeholder?: string;
}) {
  const text = displayValue(rawValue);
  const isEmpty = text === "Not set";

  return (
    <div className="px-5 py-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      {!isEditing ? (
        <div className="profile-field px-4 py-3">
          <p
            className={`text-sm leading-relaxed ${
              isEmpty ? "italic text-ink-muted" : "text-ink"
            } ${type === "textarea" ? "whitespace-pre-wrap" : ""}`}
          >
            {text}
          </p>
          {readOnlyNote && (
            <p className="mt-1.5 text-xs text-ink-muted">{readOnlyNote}</p>
          )}
        </div>
      ) : type === "textarea" ? (
        <textarea
          rows={4}
          value={rawValue}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      ) : (
        <input
          type="text"
          value={rawValue}
          required={required}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className={inputClass}
        />
      )}
    </div>
  );
}
