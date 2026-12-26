import type { Metadata } from "next";
import { MembersDirectoryView } from "@/components/community/MembersDirectoryView";
import { readMembersDirectory } from "@/lib/community/auth";
import { getServerToken, getServerViewer } from "@/lib/community/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Community Members & Founders Directory",
  description: "Explore verified founders, operators, CTOs, designers, and investors on 1008 Network.",
  alternates: { canonical: "https://www.1008.network/community/members" },
  robots: { index: true, follow: true },
};

export default async function MembersDirectoryPage() {
  const token = await getServerToken();
  const viewer = await getServerViewer().catch(() => null);
  const directory = await readMembersDirectory({}, null, token).catch(() => ({ items: [], next: null }));

  return <MembersDirectoryView initialViewer={viewer} initialDirectory={directory} />;
}
