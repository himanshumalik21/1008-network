"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import type { NotificationItem, Page, Viewer } from "@/lib/community/shared";
import { CommunityShell } from "./CommunityShell";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

export function NotificationsView({ initialViewer }: { initialViewer: Viewer | null }) {
  const router = useRouter();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [data, setData] = useState<Page<NotificationItem> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(onlyUnread = unreadOnly, cursor?: string) {
    setBusy(true);
    setError("");
    try {
      const page = await api<Page<NotificationItem>>({
        query: { view: "notifications", ...(onlyUnread && { unread: "1" }), ...(cursor && { cursor }) },
      });
      setData(prev => ({
        next: page.next,
        items: cursor && prev ? [...prev.items, ...page.items] : page.items,
      }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialViewer?.username) void load(unreadOnly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialViewer?.username, unreadOnly]);

  async function markAllRead(refreshViewer: () => Promise<void>) {
    setBusy(true);
    try {
      await api({ payload: { action: "markNotificationsRead" } });
      await load(unreadOnly);
      await refreshViewer();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function markOneRead(id: string, refreshViewer: () => Promise<void>) {
    try {
      await api({ payload: { action: "markNotificationsRead", ids: [id] } });
      setData(prev => prev ? { ...prev, items: prev.items.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n) } : prev);
      await refreshViewer();
    } catch {
      // Ignore single read error
    }
  }

  return (
    <CommunityShell initialViewer={initialViewer} onViewerChange={() => router.refresh()}>
      {({ viewer, openAuth, refreshViewer }) => (
        <>
          <header className={styles.section}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                  <Bell size={22} aria-hidden="true" className={styles.accent} /> Notifications
                </h1>
                <p className={`mt-1 text-sm ${styles.muted}`}>Replies, @mentions, reactions, security updates, and moderation notices.</p>
              </div>
              {viewer?.username && (
                <div className="flex gap-2">
                  <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => void markAllRead(refreshViewer)}>
                    <CheckCheck size={15} aria-hidden="true" /> Mark all read
                  </button>
                  <Link href="/community/settings" className={styles.action}>Preferences</Link>
                </div>
              )}
            </div>
            {viewer?.username && (
              <div className="mt-4 flex gap-1.5">
                <button type="button" className={styles.filter} aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>All</button>
                <button type="button" className={styles.filter} aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>Unread</button>
              </div>
            )}
          </header>

          <section className={styles.section}>
            {!viewer?.username ? (
              <div className="text-center py-6">
                <p className={`text-sm ${styles.muted}`}>Sign in to view your notifications.</p>
                <button type="button" className={`${styles.button} mt-3`} onClick={() => openAuth("signin")}>Sign in</button>
              </div>
            ) : (
              <>
                {error && <p role="alert" className={`mb-3 text-sm ${styles.error}`}>{error}</p>}
                {busy && !data && (
                  <div className={`grid min-h-[50dvh] place-items-center py-12 ${styles.muted}`}>
                    <InfinityLoader size="lg" layout="center" showLabel label="Loading notifications…" />
                  </div>
                )}
                {data?.items.length === 0 && <p className={`text-sm ${styles.muted}`}>{unreadOnly ? "No unread notifications." : "You have no notifications yet."}</p>}
                <ul className="space-y-2.5">
                  {data?.items.map(n => (
                    <li
                      key={n.id}
                      className={`rounded-xl border p-3.5 ${styles.line}`}
                      style={!n.readAt ? { background: "var(--accent-soft)" } : undefined}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 text-sm">
                          <p className="font-medium">{n.message}</p>
                          <p className={`text-xs ${styles.muted}`}>
                            {new Date(n.createdAt).toLocaleString("en-IN")} · {n.readAt ? "Read" : "Unread"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {n.postId && (
                            <Link href={`/community/post/${n.postId}`} className={styles.action}
                              onClick={() => { if (!n.readAt) void markOneRead(n.id, refreshViewer); }}>
                              View thread
                            </Link>
                          )}
                          {!n.readAt && (
                            <button type="button" className={styles.action} onClick={() => void markOneRead(n.id, refreshViewer)}>
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                {data?.next && (
                  <button type="button" className={`${styles.buttonSecondary} mt-4`} disabled={busy} onClick={() => void load(unreadOnly, data.next!)}>
                    Load older
                  </button>
                )}
              </>
            )}
          </section>
        </>
      )}
    </CommunityShell>
  );
}
