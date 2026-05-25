import "dotenv/config";
import { getTutorRatingStats } from "../lib/tutor-badges";

async function main() {
  const stats = await getTutorRatingStats(61);
  console.log("Stats for tutor ID 61 (airo abion):", stats);
}

main().catch(console.error);
