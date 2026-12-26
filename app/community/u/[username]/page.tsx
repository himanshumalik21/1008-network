import type { Metadata } from "next";
import { MemberProfileView } from "@/components/community/MemberProfileView";
import { readPublicProfile } from "@/lib/community/auth";
import { readFeed } from "@/lib/community/feed";
import { getServerToken, getServerViewer } from "@/lib/community/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const token = await getServerToken();
  const profile = await readPublicProfile(username, token).catch(() => null);
  if (!profile || profile.restricted) {
    return {
      title: `@${username} | 1008 Network Community`,
      robots: { index: false, follow: true },
    };
  }
  return {
    title: `${profile.displayName} (@${profile.username})`,
    description: profile.headline || profile.bio || `Member profile on 1008 Network Community.`,
    alternates: { canonical: `https://www.1008.network/community/u/${profile.username}` },
    robots: { index: true, follow: true },
  };
}

export default async function MemberProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const token = await getServerToken();
  const viewer = await getServerViewer().catch(() => null);
  const profile = await readPublicProfile(username, token).catch(() => null);
  const posts = profile
    ? await readFeed({ authorUsername: profile.username, token, limit: 20 }).catch(() => ({ items: [], next: null }))
    : { items: [], next: null };

  return <MemberProfileView initialViewer={viewer} profile={profile} initialPosts={posts} />;
}
