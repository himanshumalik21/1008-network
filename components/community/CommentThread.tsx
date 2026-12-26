"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Flag, Maximize2, MessageCircle, MoreHorizontal, Pencil, ThumbsUp, Trash2,
} from "lucide-react";
import Link from "next/link";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { reportReasons, type Comment, type Page, type Viewer } from "@/lib/community/shared";
import { api, errorText } from "./client";
import { CommunityAvatar } from "./CommunityAvatar";
import styles from "./CommunityFeed.module.css";

const DEFAULT_VISIBLE_COMMENTS = 2;
const COMMENTS_STEP = 10;

const relative = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const fullDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function CommentTime({ value }: { value: string }) {
  const date = new Date(value);
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  const unit = seconds >= 86_400 ? "day" : seconds >= 3_600 ? "hour" : "minute";
  const scale = unit === "day" ? 86_400 : unit === "hour" ? 3_600 : 60;
  const label = seconds < 60 ? "Just now" : relative.format(-Math.floor(seconds / scale), unit);
  return <time dateTime={value} title={fullDate.format(date)} className={`text-xs ${styles.muted}`}>{label}</time>;
}

function CommentNode({
  comment,
  postId,
  postAuthorUsername,
  viewer,
  depth = 0,
  onRequireAuth,
  onMutated,
  onCountDelta,
}: {
  comment: Comment;
  postId: string;
  postAuthorUsername?: string;
  viewer: Viewer | null;
  depth?: number;
  onRequireAuth: () => void;
  onMutated: (fn: (prev: Comment[]) => Comment[]) => void;
  onCountDelta?: (delta: number) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const suspended = Boolean(viewer?.suspendedUntil);
  const isPostAuthor = Boolean(postAuthorUsername && comment.username === postAuthorUsername);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function submitReply(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
    if (!replyBody.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await api<{ comment: Comment }>({ payload: { action: "comment", postId, parentId: comment.id, body: replyBody } });
      onMutated(list => list.map(c => c.id === comment.id ? { ...c, replies: [...(c.replies ?? []), res.comment] } : c));
      onCountDelta?.(1);
      setReplyBody("");
      setReplyOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "editComment", commentId: comment.id, body: editBody } });
      const now = new Date().toISOString();
      onMutated(list => list.map(c => {
        if (c.id === comment.id) return { ...c, body: editBody, editedAt: now };
        if (c.replies) return { ...c, replies: c.replies.map(r => r.id === comment.id ? { ...r, body: editBody, editedAt: now } : r) };
        return c;
      }));
      setEditing(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function removeComment() {
    setMenuOpen(false);
    if (!window.confirm("Delete this comment? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "deleteComment", commentId: comment.id } });
      const deletedCount = depth === 0 ? 1 + (comment.replies?.length ?? 0) : 1;
      onMutated(list =>
        list
          .filter(c => c.id !== comment.id)
          .map(c => ({ ...c, replies: c.replies?.filter(r => r.id !== comment.id) })),
      );
      onCountDelta?.(-deletedCount);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleHelpful() {
    if (!viewer?.username) { onRequireAuth(); return; }
    setBusy(true);
    setError("");
    try {
      const res = await api<{ helpfulCount: number; myHelpful: boolean }>({ payload: { action: "reactComment", commentId: comment.id } });
      onMutated(list => list.map(c => {
        if (c.id === comment.id) return { ...c, ...res };
        if (c.replies) return { ...c, replies: c.replies.map(r => r.id === comment.id ? { ...r, ...res } : r) };
        return c;
      }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitReport(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "report", postId, commentId: comment.id, reason: reportReason } });
      setReported(true);
      setReportOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const replyCount = comment.replies?.length ?? 0;

  return (
    <div className={depth > 0 ? styles.commentThreadLine : "pt-3"}>
      <div className="flex items-start gap-2.5">
        <CommunityAvatar username={comment.username} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <Link href={`/community/u/${comment.username}`} className="font-bold hover:underline">
                  {comment.displayName || `@${comment.username}`}
                </Link>
                {isPostAuthor && <span className={styles.commentAuthorBadge}>Author</span>}
                <span className={`text-xs ${styles.muted}`}>@{comment.username}</span>
                <span aria-hidden="true" className={`text-xs ${styles.muted}`}>·</span>
                <CommentTime value={comment.createdAt} />
                {comment.editedAt && <span className={`text-xs ${styles.muted}`}>· Edited</span>}
                {busy && <InfinityLoader size="xs" label="Updating comment…" />}
              </div>
            </div>

            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-label="Comment options"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen(v => !v)}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--surface)] ${styles.muted}`}
              >
                <MoreHorizontal size={15} aria-hidden="true" />
              </button>
              {menuOpen && (
                <div role="menu" aria-label="Comment actions" className={styles.postMenu}>
                  {comment.canEdit && !editing && (
                    <button type="button" role="menuitem" className={styles.postMenuItem} onClick={() => { setMenuOpen(false); setEditBody(comment.body); setEditing(true); }}>
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  )}
                  {comment.canDelete && (
                    <button type="button" role="menuitem" disabled={busy} className={`${styles.postMenuItem} ${styles.error}`} onClick={() => void removeComment()}>
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                  {reported ? (
                    <span role="status" className={`flex items-center gap-2 px-3 py-2 text-xs font-medium ${styles.muted}`}>
                      <Flag size={14} aria-hidden="true" /> Reported
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      className={styles.postMenuItem}
                      onClick={() => {
                        setMenuOpen(false);
                        if (!viewer?.username) onRequireAuth();
                        else setReportOpen(v => !v);
                      }}
                    >
                      <Flag size={14} aria-hidden="true" />
                      <span>Report</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {editing ? (
            <form className="mt-2 grid gap-2" onSubmit={saveEdit}>
              <textarea className={styles.commentPill} rows={2} required minLength={2} maxLength={1200} value={editBody} disabled={busy} onChange={e => setEditBody(e.target.value)} />
              <div className="flex gap-2">
                <button type="submit" className={`${styles.button} min-h-[34px] rounded-full px-4`} disabled={busy}>
                  {busy ? <InfinityLoader size="xs" showLabel label="Saving…" /> : "Save"}
                </button>
                <button type="button" className={`${styles.buttonSecondary} min-h-[34px] rounded-full px-4`} disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{comment.body}</p>
          )}

          <div className="-ml-2 mt-1 flex items-center gap-2">
            <button type="button" className={styles.action} aria-pressed={comment.myHelpful} disabled={busy || suspended} onClick={() => void toggleHelpful()}>
              <ThumbsUp size={14} aria-hidden="true" className={comment.myHelpful ? "fill-current" : undefined} />
              <span>Like</span>
              {comment.helpfulCount > 0 && <span className="tabular-nums">{comment.helpfulCount}</span>}
            </button>
            {depth === 0 && !suspended && (
              <button type="button" className={styles.action} onClick={() => { if (!viewer?.username) onRequireAuth(); else setReplyOpen(v => !v); }}>
                <MessageCircle size={14} aria-hidden="true" />
                <span>Reply</span>
                {replyCount > 0 && <span className="tabular-nums">{replyCount}</span>}
              </button>
            )}
          </div>

          {reportOpen && (
            <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={submitReport}>
              <CustomSelect
                ariaLabel="Report reason"
                value={reportReason}
                placeholder="Choose a reason"
                variant="field"
                className="min-w-[210px] flex-1"
                options={reportReasons.map(r => ({ value: r, label: r }))}
                onChange={setReportReason}
              />
              <button className={styles.button} disabled={busy || !reportReason}>Send report</button>
              <button type="button" className={styles.buttonSecondary} onClick={() => setReportOpen(false)}>Cancel</button>
            </form>
          )}

          {replyOpen && (
            <form className="mt-2 grid gap-2" onSubmit={submitReply}>
              <textarea
                className={styles.commentPill}
                rows={1}
                required
                minLength={2}
                maxLength={1200}
                placeholder="Add a Comment"
                aria-label={`Reply to @${comment.username}`}
                value={replyBody}
                disabled={busy}
                onChange={e => setReplyBody(e.target.value)}
              />
              {replyBody.trim().length > 0 && (
                <div className="flex justify-end gap-2">
                  <button type="button" className={`${styles.buttonSecondary} min-h-[34px] rounded-full px-3.5 text-xs`} disabled={busy} onClick={() => { setReplyBody(""); setReplyOpen(false); }}>
                    Cancel
                  </button>
                  <button type="submit" className={`${styles.button} min-h-[34px] rounded-full px-4 text-xs`} disabled={busy || replyBody.trim().length < 2}>
                    {busy ? <InfinityLoader size="xs" showLabel label="Posting…" /> : "Comment"}
                  </button>
                </div>
              )}
            </form>
          )}

          {error && <p role="alert" className={`mt-1 text-xs ${styles.error}`}>{error}</p>}
        </div>
      </div>

      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-2.5 space-y-2.5">
          {comment.replies.map(reply => (
            <CommentNode
              key={reply.id}
              comment={reply}
              postId={postId}
              postAuthorUsername={postAuthorUsername}
              viewer={viewer}
              depth={1}
              onRequireAuth={onRequireAuth}
              onMutated={onMutated}
              onCountDelta={onCountDelta}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommentThread({
  postId,
  postAuthorUsername,
  totalCommentCount = 0,
  viewer,
  initialThread,
  onRequireAuth,
  onCountDelta,
}: {
  postId: string;
  postAuthorUsername?: string;
  totalCommentCount?: number;
  viewer: Viewer | null;
  initialThread?: Page<Comment> | null;
  onRequireAuth: () => void;
  onCountDelta?: (delta: number) => void;
}) {
  const [thread, setThread] = useState<Page<Comment> | null>(initialThread ?? null);
  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE_COMMENTS);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(!initialThread);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const suspended = Boolean(viewer?.suspendedUntil);
  const hasTypedText = body.trim().length > 0;

  async function loadComments(cursor?: string) {
    if (cursor) setLoadingMore(true);
    else setLoading(true);
    setError("");
    try {
      const page = await api<Page<Comment>>({
        query: { view: "comments", post: postId, sort: "newest", ...(cursor && { cursor }) },
      });
      setThread(prev => ({
        next: page.next,
        items: cursor && prev ? [...prev.items, ...page.items.filter(item => !prev.items.some(old => old.id === item.id))] : page.items,
      }));
      if (cursor) {
        setVisibleCount(prev => prev + COMMENTS_STEP);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!initialThread) void loadComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function submitTopComment(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
    if (!hasTypedText) return;
    setPending(true);
    setError("");
    try {
      const result = await api<{ comment: Comment }>({ payload: { action: "comment", postId, body } });
      setThread(prev => ({ items: [result.comment, ...(prev?.items ?? [])], next: prev?.next ?? null }));
      onCountDelta?.(1);
      setBody("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function handleSeeMore() {
    if (!thread) return;
    const nextVisible = visibleCount + COMMENTS_STEP;
    if (thread.items.length >= nextVisible || !thread.next) {
      setVisibleCount(nextVisible);
      return;
    }
    await loadComments(thread.next);
  }

  const allItems = thread?.items ?? [];
  const visibleItems = allItems.slice(0, visibleCount);
  const loadedRemaining = Math.max(0, allItems.length - visibleItems.length);
  const hasMoreToShow = loadedRemaining > 0 || Boolean(thread?.next);
  const visibleNestedCount = visibleItems.reduce((sum, item) => sum + 1 + (item.replies?.length ?? 0), 0);
  const approxRemaining = thread?.next
    ? Math.max(loadedRemaining, totalCommentCount - visibleNestedCount)
    : loadedRemaining;

  return (
    <div className="space-y-3">
      {!suspended && (
        <form onSubmit={submitTopComment} className="space-y-2">
          <div className={styles.commentComposerRow}>
            {viewer?.username ? (
              <CommunityAvatar username={viewer.username} />
            ) : (
              <span className={`${styles.avatar} ${styles.commentAvatarSm}`} aria-hidden="true">?</span>
            )}
            <textarea
              className={styles.commentPill}
              rows={hasTypedText ? 2 : 1}
              required={Boolean(viewer?.username)}
              minLength={2}
              maxLength={1200}
              placeholder="Add a Comment"
              aria-label="Add a Comment"
              value={body}
              disabled={pending}
              onFocus={() => { if (!viewer?.username) onRequireAuth(); }}
              onChange={e => setBody(e.target.value)}
            />
          </div>

          {hasTypedText && (
            <div className="flex justify-end">
              <button
                type="submit"
                className={`${styles.button} min-h-[36px] rounded-full px-5 text-xs`}
                disabled={pending || body.trim().length < 2}
              >
                {pending ? <InfinityLoader size="xs" showLabel label="Commenting…" /> : "Comment"}
              </button>
            </div>
          )}
        </form>
      )}

      {error && <p role="alert" className={`text-sm ${styles.error}`}>{error}</p>}

      {loading && !thread && (
        <div role="status" aria-live="polite" className="space-y-3 py-3">
          <div className={`grid place-items-center py-4 ${styles.muted}`}>
            <InfinityLoader size="md" layout="center" showLabel label="Loading comments…" />
          </div>
          {[0, 1].map(idx => (
            <div key={idx} className="flex items-start gap-2.5" aria-hidden="true">
              <div className={`${styles.avatar} ${styles.commentAvatarSm} ${styles.skeletonBar}`} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className={`${styles.skeletonBar} h-3 w-36`} />
                <div className={`${styles.skeletonBar} h-3 w-5/6`} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && allItems.length === 0 && (
        <p className={`pt-1 text-sm ${styles.muted}`}>No comments yet. Add the first comment above.</p>
      )}

      {visibleItems.length > 0 && (
        <div className="space-y-3">
          {visibleItems.map(comment => (
            <CommentNode
              key={comment.id}
              comment={comment}
              postId={postId}
              postAuthorUsername={postAuthorUsername}
              viewer={viewer}
              onRequireAuth={onRequireAuth}
              onCountDelta={onCountDelta}
              onMutated={updater => setThread(prev => prev ? { ...prev, items: updater(prev.items) } : prev)}
            />
          ))}
        </div>
      )}

      {loadingMore && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 py-2">
          <InfinityLoader size="xs" showLabel label="Loading comments…" />
        </div>
      )}

      {hasMoreToShow && !loadingMore && (
        <div className="pt-1">
          <button
            type="button"
            className={styles.seeMoreCommentsBtn}
            onClick={() => void handleSeeMore()}
          >
            <span className={styles.seeMoreIconCircle} aria-hidden="true">
              <Maximize2 size={12} />
            </span>
            <span>
              {approxRemaining > 0
                ? `See ${approxRemaining} more ${approxRemaining === 1 ? "comment" : "comments"}`
                : "See more comments"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
