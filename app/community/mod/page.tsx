import type { Metadata } from "next";
import { ModerationPageView } from "@/components/community/ModerationPageView";
import { getServerViewer } from "@/lib/community/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation & Administration",
  robots: { index: false, follow: false },
};

export default async function ModerationPage() {
  const viewer = await getServerViewer().catch(() => null);
  return <ModerationPageView initialViewer={viewer} />;
}
