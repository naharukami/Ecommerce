import { ListingForm } from "@/components/ListingForm";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function NewListingPage() {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const tutorProfile = await prisma.tutor_profiles.findUnique({
    where: { user_id: session.id },
    select: { status: true },
  });

  if (!tutorProfile || tutorProfile.status !== "approved") {
    redirect("/tutor/dashboard");
  }

  return (
    <div className="space-y-8 max-w-lg mx-auto">
      <div className="space-y-2">
        <h1 className="display-title text-3xl font-extrabold text-ink">Create Listing</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Add a subject or course you can tutor.
        </p>
      </div>
      <div className="card-surface p-6 sm:p-8 shadow-md">
        <ListingForm />
      </div>
    </div>
  );
}
