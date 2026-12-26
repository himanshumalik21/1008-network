import type { Metadata } from "next";
import { NotificationsView } from "@/components/community/NotificationsView";
import { getServerViewer } from "@/lib/community/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

export default async function NotificationsPage() {
  const viewer = await getServerViewer().catch(() => null);
  return <NotificationsView initialViewer={viewer} />;
}
