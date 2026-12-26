"use client";

import { useState, type FormEvent } from "react";
import { Briefcase, MapPin, Search, Users } from "lucide-react";
import Link from "next/link";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import type { MemberCard, Page, Viewer } from "@/lib/community/shared";
import { CommunityAvatar } from "./CommunityAvatar";
import { CommunityShell } from "./CommunityShell";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

export function MembersDirectoryView({
  initialViewer,
  initialDirectory,
}: {
  initialViewer: Viewer | null;
  initialDirectory: Page<MemberCard>;
}) {
  const [members, setMembers] = useState<MemberCard[]>(initialDirectory.items);
  const [next, setNext] = useState<string | null>(initialDirectory.next);
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function searchMembers(event?: FormEvent, cursor?: string) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<Page<MemberCard>>({
        query: {
          view: "members",
          ...(q.trim() && { q: q.trim() }),
          ...(location.trim() && { location: location.trim() }),
          ...(role.trim() && { role: role.trim() }),
          ...(cursor && { cursor }),
        },
      });
      setMembers(prev => cursor ? [...prev, ...data.items] : data.items);
      setNext(data.next);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CommunityShell initialViewer={initialViewer}>
      {() => (
        <>
          <header className={styles.section}>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              <Users size={24} aria-hidden="true" className={styles.accent} /> Member Directory
            </h1>
            <p className={`mt-1 text-sm ${styles.muted}`}>
              Discover founders, CTOs, investors, designers, and operators open to collaboration.
            </p>

            <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_11rem_11rem_auto]" onSubmit={e => void searchMembers(e)}>
              <label className="relative">
                <span className="sr-only">Search members</span>
                <Search size={16} aria-hidden="true" className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${styles.muted}`} />
                <input className={`${styles.field} ${styles.fieldIcon}`} placeholder="Name, @username, company or skill…" value={q} onChange={e => setQ(e.target.value)} />
              </label>
              <input className={styles.field} aria-label="Filter by city" placeholder="City (e.g. Mumbai)" value={location} onChange={e => setLocation(e.target.value)} />
              <input className={styles.field} aria-label="Filter by role" placeholder="Role (e.g. CTO)" value={role} onChange={e => setRole(e.target.value)} />
              <button type="submit" className={styles.button} disabled={busy}>{busy ? "Searching…" : "Filter"}</button>
            </form>
          </header>

          <section className={styles.section}>
            {error && <p role="alert" className={`mb-4 text-sm ${styles.error}`}>{error}</p>}
            {members.length === 0 ? (
              <p className={`text-sm ${styles.muted}`}>No public member profiles matched these filters.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {members.map(m => (
                  <Link
                    key={m.username}
                    href={`/community/u/${m.username}`}
                    className={`flex flex-col gap-3 rounded-2xl border p-4 transition-colors hover:border-indigo-400 ${styles.line}`}
                  >
                    <div className="flex items-start gap-3">
                      <CommunityAvatar username={m.username} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{m.displayName}</p>
                        <p className={`truncate text-xs ${styles.muted}`}>@{m.username}</p>
                        {(m.roleTitle || m.company) && (
                          <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium">
                            <Briefcase size={12} aria-hidden="true" />
                            <span>{[m.roleTitle, m.company].filter(Boolean).join(" · ")}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    {m.headline && <p className={`line-clamp-2 text-sm ${styles.muted}`}>{m.headline}</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
                      {m.location && <span className={styles.badge}><MapPin size={11} aria-hidden="true" /> {m.location}</span>}
                      {m.skills.slice(0, 3).map(s => <span key={s} className={styles.badge}>{s}</span>)}
                      <span className={`ml-auto text-xs ${styles.muted}`}>{m.postCount} posts</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {next && (
              <button type="button" className={`${styles.buttonSecondary} mt-5`} disabled={busy} onClick={() => void searchMembers(undefined, next)}>
                {busy ? <InfinityLoader size="xs" showLabel label="Loading…" /> : "Load more members"}
              </button>
            )}
          </section>
        </>
      )}
    </CommunityShell>
  );
}
