"use client";

import { ArrowLeft, Briefcase, ExternalLink, Globe, LockKeyhole, MapPin, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Page, Post, PublicProfile, Viewer } from "@/lib/community/shared";
import { CommunityAvatar } from "./CommunityAvatar";
import { CommunityShell } from "./CommunityShell";
import { PostCard } from "./PostCard";
import styles from "./CommunityFeed.module.css";

export function MemberProfileView({
  initialViewer,
  profile,
  initialPosts,
}: {
  initialViewer: Viewer | null;
  profile: PublicProfile | null;
  initialPosts: Page<Post>;
}) {
  const router = useRouter();

  return (
    <CommunityShell initialViewer={initialViewer} onViewerChange={() => router.refresh()}>
      {({ viewer, openAuth }) => {
        const isOwner = Boolean(viewer?.username && profile && viewer.username === profile.username);

        return (
          <>
            <header className={styles.section}>
              <Link href="/community/members" className={`inline-flex items-center gap-1.5 text-sm font-semibold hover:underline ${styles.muted}`}>
                <ArrowLeft size={16} aria-hidden="true" /> Member Directory
              </Link>
            </header>

            {!profile ? (
              <section className={styles.section}>
                <h1 className="text-xl font-bold">Member not found</h1>
                <p className={`mt-2 text-sm ${styles.muted}`}>This profile does not exist or is unavailable.</p>
                <Link href="/community" className={`${styles.buttonSecondary} mt-4`}>Back to Feed</Link>
              </section>
            ) : (
              <>
                <section className={styles.section}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <CommunityAvatar username={profile.username} official={profile.official} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="text-2xl font-bold tracking-tight">{profile.displayName}</h1>
                          {profile.role !== "MEMBER" && <span className={styles.pillar}>{profile.role}</span>}
                        </div>
                        <p className={`text-sm ${styles.muted}`}>@{profile.username}</p>
                        {profile.headline && <p className="mt-1.5 text-sm font-medium">{profile.headline}</p>}
                        <div className={`mt-2 flex flex-wrap gap-3 text-xs ${styles.muted}`}>
                          {(profile.roleTitle || profile.company) && (
                            <span className="inline-flex items-center gap-1"><Briefcase size={13} aria-hidden="true" /> {[profile.roleTitle, profile.company].filter(Boolean).join(" · ")}</span>
                          )}
                          {profile.location && (
                            <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" /> {profile.location}</span>
                          )}
                          {profile.industry && <span>{profile.industry}</span>}
                          <span>Joined {new Date(profile.joinedAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                        </div>
                      </div>
                    </div>

                    {isOwner && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={styles.badge}>Profile {profile.completionPercent}% complete</span>
                        <Link href="/community/settings" className={styles.buttonSecondary}>
                          <Pencil size={14} aria-hidden="true" /> Edit profile
                        </Link>
                      </div>
                    )}
                  </div>

                  {profile.restricted ? (
                    <div className={`mt-5 rounded-xl border p-4 text-sm ${styles.line}`} style={{ background: "var(--surface)" }}>
                      <p className="flex items-center gap-2 font-semibold"><LockKeyhole size={15} aria-hidden="true" /> Members-only profile</p>
                      <p className={`mt-1 ${styles.muted}`}>Sign in to view this member’s biography, skills, and collaboration preferences.</p>
                      <button type="button" className={`${styles.button} mt-3`} onClick={() => openAuth("signin")}>Sign in</button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {profile.bio && <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio}</p>}

                      {(profile.websiteUrl || profile.linkedinUrl) && (
                        <div className="flex flex-wrap gap-3 text-xs font-semibold">
                          {profile.websiteUrl && (
                            <a href={profile.websiteUrl} target="_blank" rel="ugc nofollow noopener noreferrer" className="inline-flex items-center gap-1 underline">
                              <Globe size={13} aria-hidden="true" /> Website <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          )}
                          {profile.linkedinUrl && (
                            <a href={profile.linkedinUrl} target="_blank" rel="ugc nofollow noopener noreferrer" className="inline-flex items-center gap-1 underline">
                              LinkedIn <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      )}

                      <div className="grid gap-4 sm:grid-cols-3">
                        {profile.skills.length > 0 && (
                          <div>
                            <h2 className={`text-xs font-bold uppercase tracking-wider ${styles.muted}`}>Skills</h2>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {profile.skills.map(s => <span key={s} className={styles.badge}>{s}</span>)}
                            </div>
                          </div>
                        )}
                        {profile.seekingHelp.length > 0 && (
                          <div>
                            <h2 className={`text-xs font-bold uppercase tracking-wider ${styles.muted}`}>Looking for help with</h2>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {profile.seekingHelp.map(s => <span key={s} className={styles.badge}>{s}</span>)}
                            </div>
                          </div>
                        )}
                        {profile.offeringHelp.length > 0 && (
                          <div>
                            <h2 className={`text-xs font-bold uppercase tracking-wider ${styles.muted}`}>Can help others with</h2>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {profile.offeringHelp.map(s => <span key={s} className={styles.badge}>{s}</span>)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                <section aria-labelledby="member-posts">
                  <div className={`border-b px-4 py-3 sm:px-7 ${styles.line}`}>
                    <h2 id="member-posts" className="text-base font-bold">
                      Posts ({profile.postCount}) · Comments ({profile.commentCount})
                    </h2>
                  </div>
                  {initialPosts.items.length === 0 ? (
                    <p className={`${styles.section} text-sm ${styles.muted}`}>No visible posts published yet.</p>
                  ) : (
                    initialPosts.items.map(post => (
                      <PostCard key={post.id} post={post} viewer={viewer} onRequireAuth={() => openAuth("signin")} />
                    ))
                  )}
                </section>
              </>
            )}
          </>
        );
      }}
    </CommunityShell>
  );
}
