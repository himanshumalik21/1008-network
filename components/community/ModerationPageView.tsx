"use client";

import { useRouter } from "next/navigation";
import type { Viewer } from "@/lib/community/shared";
import { CommunityShell } from "./CommunityShell";
import { Moderation } from "./Moderation";
import styles from "./CommunityFeed.module.css";

export function ModerationPageView({ initialViewer }: { initialViewer: Viewer | null }) {
  const router = useRouter();
  return (
    <CommunityShell initialViewer={initialViewer} onViewerChange={() => router.refresh()}>
      {({ viewer, openAuth }) => (
        viewer?.moderator && !viewer.suspendedUntil ? (
          <Moderation isAdmin={viewer.admin} />
        ) : (
          <section className={styles.section}>
            <h1 className="text-xl font-bold">Moderator access required</h1>
            <p className={`mt-2 text-sm ${styles.muted}`}>
              {viewer ? "Your account does not have moderation permissions." : "Sign in with a moderator account to continue."}
            </p>
            {!viewer && <button type="button" className={`${styles.button} mt-4`} onClick={() => openAuth("signin")}>Sign in</button>}
          </section>
        )
      )}
    </CommunityShell>
  );
}
