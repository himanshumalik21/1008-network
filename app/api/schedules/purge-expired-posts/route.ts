import { handleSchedule } from "@vercel/schedules";
import { purgeExpiredCommunityPosts } from "@/lib/community/feed";

export const maxDuration = 60;
export const preferredRegion = ["iad1"];

/**
 * Private Vercel Schedule target running daily to permanently delete community
 * posts older than 45 days (with cascading cleanup of child records).
 */
export const POST = handleSchedule(async (metadata) => {
  const result = await purgeExpiredCommunityPosts();
  console.info(
    `[community] schedule=${metadata.name} execution=${metadata.executionId} deletedPosts=${result.deletedPosts} cutoff=${result.cutoffIso}`,
  );
});
