"use client";

import { useState } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Comment, Page, Post, Viewer } from "@/lib/community/shared";
import { pillars } from "@/lib/community/shared";
import { CommentThread } from "./CommentThread";
import { CommunityShell } from "./CommunityShell";
import { PostCard } from "./PostCard";
import styles from "./CommunityFeed.module.css";

export function PostDetailView({
  initialViewer,
  initialPost,
  initialComments,
  restricted,
}: {
  initialViewer: Viewer | null;
  initialPost: Post | null;
  initialComments: Page<Comment> | null;
  restricted?: boolean;
}) {
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(initialPost);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup" | "reset" | null>(null);
  const pillarName = post ? pillars.find(p => p.id === post.pillar)?.name : null;

  return (
    <CommunityShell
      initialViewer={initialViewer}
      authModalMode={authModalMode}
      onCloseAuthModal={() => setAuthModalMode(null)}
      onViewerChange={() => router.refresh()}
      onRequestAuth={mode => setAuthModalMode(mode)}
    >
      {({ viewer, openAuth }) => (
        <>
          <header className={styles.section}>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Link href="/community" className={`inline-flex items-center gap-1.5 font-semibold hover:underline ${styles.muted}`}>
                <ArrowLeft size={16} aria-hidden="true" /> Back to Community
              </Link>
              {post && pillarName && (
                <>
                  <span aria-hidden="true" className={styles.muted}>/</span>
                  <Link href={`/community?pillar=${post.pillar}`} className="font-semibold hover:underline">
                    {pillarName}
                  </Link>
                </>
              )}
            </div>
          </header>

          {restricted ? (
            <section className={styles.section}>
              <div className="rounded-2xl border p-6 text-center" style={{ background: "var(--surface)" }}>
                <LockKeyhole size={28} aria-hidden="true" className={`mx-auto ${styles.accent}`} />
                <h1 className="mt-3 text-xl font-bold">Members-only discussion</h1>
                <p className={`mt-2 text-sm ${styles.muted}`}>
                  Sign in with your 1008 Network member account to read and participate in this thread.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" className={styles.button} onClick={() => openAuth("signin")}>Sign in</button>
                  <button type="button" className={styles.buttonSecondary} onClick={() => openAuth("signup")}>Join community</button>
                </div>
              </div>
            </section>
          ) : !post ? (
            <section className={styles.section}>
              <h1 className="text-xl font-bold">Discussion not found</h1>
              <p className={`mt-2 text-sm ${styles.muted}`}>This post may have been removed by its author or moderators.</p>
              <Link href="/community" className={`${styles.buttonSecondary} mt-4`}>Return to feed</Link>
            </section>
          ) : (
            <>
              <PostCard
                post={post}
                viewer={viewer}
                onRequireAuth={() => openAuth("signin")}
                onDeleted={() => router.push("/community")}
              />
              <section className={styles.section} aria-label="Full discussion thread">
                <CommentThread
                  postId={post.id}
                  postAuthorUsername={post.username}
                  totalCommentCount={post.commentCount}
                  viewer={viewer}
                  initialThread={initialComments}
                  onRequireAuth={() => openAuth("signin")}
                  onCountDelta={delta => setPost(prev => prev ? { ...prev, commentCount: Math.max(0, prev.commentCount + delta) } : prev)}
                />
              </section>
            </>
          )}
        </>
      )}
    </CommunityShell>
  );
}
