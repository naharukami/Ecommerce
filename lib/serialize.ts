import { Prisma } from "@prisma/client";

export function serializeListing<T extends { rate_per_hour?: Prisma.Decimal | null }>(
  listing: T,
) {
  return {
    ...listing,
    rate_per_hour:
      listing.rate_per_hour != null
        ? Number(listing.rate_per_hour)
        : null,
  };
}
