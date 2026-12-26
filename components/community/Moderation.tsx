"use client";

import { useEffect, useState } from "react";
import { Pin, Shield } from "lucide-react";
import Link from "next/link";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { CustomSelect } from "@/components/ui/CustomSelect";
import type { AdminStats, AuditEntry, MemberRole, ModPost, ModUser, Page, Report } from "@/lib/community/shared";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

type Tab = "reports" | "posts" | "users" | "audit";

export function Moderation({ isAdmin }: { isAdmin: boolean }) {
  const [tab, setTab] = useState<Tab>("reports");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<Page<Report> | null>(null);
  const [posts, setPosts] = useState<Page<ModPost> | null>(null);
  const [users, setUsers] = useState<Page<ModUser> | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [audit, setAudit] = useState<Page<AuditEntry> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refreshAll(activeTab = tab) {
    setBusy(true);
    setError("");
    try {
      const statsRes = await api<{ stats: AdminStats }>({ query: { view: "modStats" } });
      setStats(statsRes.stats);
      if (activeTab === "reports") setReports(await api<Page<Report>>({ query: { view: "reports" } }));
      if (activeTab === "posts") setPosts(await api<Page<ModPost>>({ query: { view: "modPosts" } }));
      if (activeTab === "users") setUsers(await api<Page<ModUser>>({ query: { view: "modUsers", ...(userQuery && { q: userQuery }) } }));
      if (activeTab === "audit") setAudit(await api<Page<AuditEntry>>({ query: { view: "auditLogs" } }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refreshAll(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function resolveReport(id: string, decision: "dismiss" | "hide" | "suspend" | "ban") {
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "resolveReport", id, decision } });
      setNotice("Report resolved and logged.");
      await refreshAll("reports");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function modPost(postId: string, operation: "pin" | "unpin" | "hide" | "restore") {
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "modPost", postId, operation } });
      setNotice(`Post ${operation} complete.`);
      await refreshAll("posts");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function modUser(userId: string, operation: "suspend" | "unsuspend" | "ban" | "unban" | "setRole", role?: MemberRole) {
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "modUser", userId, operation, ...(role && { role }) } });
      setNotice("Member updated.");
      await refreshAll("users");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function importStarterPosts() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await api<{ added: number }>({ payload: { action: "addWebsitePosts" } });
      setNotice(res.added ? `Added ${res.added} starter discussions.` : "Starter discussions are already present.");
      await refreshAll(tab);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className={styles.section}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Shield size={22} aria-hidden="true" className={styles.accent} /> Moderation & Admin
              <span className={styles.badge}>45-day auto-purge active</span>
            </h1>
            <p className={`mt-1 text-sm ${styles.muted}`}>Server-verified moderation queue, post pinning, member access control, and audit logs. Posts older than 45 days are automatically purged daily.</p>
          </div>
          <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => void importStarterPosts()}>
            Sync starter discussions
          </button>
        </div>

        {stats && (
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Members", stats.members],
              ["Public posts", stats.publicPosts],
              ["Members-only", stats.membersOnlyPosts],
              ["Comments", stats.comments],
              ["Open reports", stats.openReports],
              ["Restricted", stats.suspendedUsers],
            ].map(([label, val]) => (
              <div key={String(label)} className={`rounded-xl border p-3 ${styles.line}`} style={{ background: "var(--surface)" }}>
                <dt className={`text-xs font-semibold ${styles.muted}`}>{label}</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums">{val}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Moderation sections">
          {([
            ["reports", "Report Queue"],
            ["posts", "Posts"],
            ["users", "Members"],
            ["audit", "Audit Log"],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={styles.filter} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-7 space-y-4">
        {notice && <p role="status" className={`text-sm ${styles.success}`}>{notice}</p>}
        {error && <p role="alert" className={`text-sm ${styles.error}`}>{error}</p>}
        {busy && (
          <div className={`grid min-h-[45dvh] place-items-center py-12 ${styles.muted}`}>
            <InfinityLoader size="lg" layout="center" showLabel label="Loading moderation queue…" />
          </div>
        )}

        {tab === "reports" && reports && (
          <ul className="space-y-3">
            {reports.items.length === 0 && <li className={`text-sm ${styles.muted}`}>No open reports in queue.</li>}
            {reports.items.map(r => (
              <li key={r.id} className={`rounded-xl border p-4 ${styles.line}`}>
                <p className={`text-xs font-semibold ${styles.muted}`}>{r.reason} · {r.target} by @{r.username}</p>
                <p className="mt-1 font-bold">{r.title}</p>
                <p className={`mt-1 whitespace-pre-wrap text-sm ${styles.muted}`}>{r.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => void resolveReport(r.id, "dismiss")}>Dismiss</button>
                  <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => void resolveReport(r.id, "hide")}>Hide content</button>
                  <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => {
                    if (window.confirm(`Hide content and suspend @${r.username} for 7 days?`)) void resolveReport(r.id, "suspend");
                  }}>Hide & suspend 7d</button>
                  <button type="button" className={styles.button} disabled={busy} onClick={() => {
                    if (window.confirm(`Permanently ban @${r.username}?`)) void resolveReport(r.id, "ban");
                  }}>Hide & ban</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {tab === "posts" && posts && (
          <ul className="space-y-2.5">
            {posts.items.map(p => (
              <li key={p.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${styles.line}`}>
                <div className="min-w-0 flex-1">
                  <Link href={`/community/post/${p.id}`} className="font-bold hover:underline">{p.title}</Link>
                  <p className={`text-xs ${styles.muted}`}>
                    @{p.username} · {p.pillar} · {p.visibility} · {p.commentCount} replies
                    {p.pinnedAt && " · Pinned"}
                    {p.hiddenAt && " · Hidden"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={styles.action} disabled={busy} onClick={() => void modPost(p.id, p.pinnedAt ? "unpin" : "pin")}>
                    <Pin size={14} aria-hidden="true" /> {p.pinnedAt ? "Unpin" : "Pin"}
                  </button>
                  <button type="button" className={styles.action} disabled={busy} onClick={() => void modPost(p.id, p.hiddenAt ? "restore" : "hide")}>
                    {p.hiddenAt ? "Restore" : "Hide"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {tab === "users" && users && (
          <div className="space-y-3">
            <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); void refreshAll("users"); }}>
              <input className={`${styles.field} max-w-xs`} placeholder="Search @username or name…" value={userQuery} onChange={e => setUserQuery(e.target.value)} />
              <button type="submit" className={styles.buttonSecondary}>Filter</button>
            </form>
            <ul className="space-y-2.5">
              {users.items.map(u => (
                <li key={u.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${styles.line}`}>
                  <div>
                    <Link href={`/community/u/${u.username}`} className="font-bold hover:underline">{u.displayName} (@{u.username})</Link>
                    <p className={`text-xs ${styles.muted}`}>
                      Role: {u.role} · {u.postCount} posts
                      {u.bannedAt && " · BANNED"}
                      {u.suspendedUntil && !u.bannedAt && " · Suspended"}
                      {u.deactivatedAt && " · Deactivated"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isAdmin && (
                      <CustomSelect
                        ariaLabel={`Role for @${u.username}`}
                        value={u.role}
                        variant="compact"
                        className="w-[132px]"
                        options={[
                          { value: "MEMBER", label: "Member" },
                          { value: "MODERATOR", label: "Moderator" },
                          { value: "ADMIN", label: "Admin" },
                        ]}
                        onChange={val => void modUser(u.id, "setRole", val as MemberRole)}
                      />
                    )}
                    <button type="button" className={styles.action} disabled={busy}
                      onClick={() => void modUser(u.id, u.suspendedUntil ? "unsuspend" : "suspend")}>
                      {u.suspendedUntil ? "Unsuspend" : "Suspend 7d"}
                    </button>
                    <button type="button" className={styles.action} disabled={busy}
                      onClick={() => { if (u.bannedAt || window.confirm(`Ban @${u.username}?`)) void modUser(u.id, u.bannedAt ? "unban" : "ban"); }}>
                      {u.bannedAt ? "Unban" : "Ban"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "audit" && audit && (
          <ul className="space-y-2">
            {audit.items.length === 0 && <li className={`text-sm ${styles.muted}`}>No moderation events recorded yet.</li>}
            {audit.items.map(entry => (
              <li key={entry.id} className={`rounded-xl border p-3 text-sm ${styles.line}`}>
                <span className="font-bold">{entry.action}</span> · {entry.targetType} <code>{entry.targetId.slice(0, 8)}</code>
                {entry.details && <span> — {entry.details}</span>}
                <p className={`text-xs ${styles.muted}`}>
                  By {entry.actorUsername ? `@${entry.actorUsername}` : "system"} · {new Date(entry.createdAt).toLocaleString("en-IN")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
