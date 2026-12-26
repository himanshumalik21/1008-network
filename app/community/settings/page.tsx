import type { Metadata } from "next";
import { SettingsView } from "@/components/community/SettingsView";
import { getServerViewer } from "@/lib/community/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account & Privacy Settings",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const viewer = await getServerViewer().catch(() => null);
  return <SettingsView initialViewer={viewer} />;
}
