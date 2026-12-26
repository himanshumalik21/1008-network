import { MetadataRoute } from "next";
import { initialKnowledgeResources } from "@/data/knowledgeResources";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.1008.network";
  const now = new Date().toISOString();

  const coreRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/community`, lastModified: now, changeFrequency: "hourly", priority: 0.95 },
    { url: `${baseUrl}/community/members`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/knowledge`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/network/find-a-co-founder-india`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/network/startup-jobs-india`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const dynamicKnowledge: MetadataRoute.Sitemap = initialKnowledgeResources.map((res) => ({
    url: `${baseUrl}/knowledge/${res.slug}`,
    lastModified: res.publishedAt || now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  let dynamicCommunityPosts: MetadataRoute.Sitemap = [];
  const db = getDb();
  if (db) {
    try {
      const publicPosts = await db.communityPost.findMany({
        where: { visibility: "PUBLIC", hiddenAt: null, deletedAt: null },
        orderBy: [{ createdAt: "desc" }],
        take: 200,
        select: { id: true, activityAt: true },
      });
      dynamicCommunityPosts = publicPosts.map((p) => ({
        url: `${baseUrl}/community/post/${p.id}`,
        lastModified: p.activityAt.toISOString(),
        changeFrequency: "daily",
        priority: 0.8,
      }));
    } catch {
      dynamicCommunityPosts = [];
    }
  }

  return [
    ...coreRoutes,
    ...dynamicKnowledge,
    ...dynamicCommunityPosts,
  ];
}
