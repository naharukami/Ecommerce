import { ListingForm } from "@/components/ListingForm";

export default function NewListingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="display-title text-3xl">Create listing</h1>
        <p className="mt-2 text-ink-muted">
          Add a subject or course you can tutor.
        </p>
      </div>
      <ListingForm />
    </div>
  );
}
