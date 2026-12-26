"use client";

import { useState, type FormEvent } from "react";
import { CornerDownRight, Flag, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import Link from "next/link";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { reportReasons, type Comment, type Page, type Viewer } from "@/lib/community/shared";
import { api, errorText } from "./client";
import { CommunityAvatar } from "./CommunityAvatar";
import styles from "./CommunityFeed.module.css";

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
  viewer,
  depth = 0,
  onRequireAuth,
  onMutated,
}: {
  comment: Comment;
  postId: string;
  viewer: Viewer | null;
  depth?: number;
  onRequireAuth: () => void;
  onMutated: (fn: (prev: Comment[]) => Comment[]) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const suspended = Boolean(viewer?.suspendedUntil);

  async function submitReply(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
    setBusy(true);
    setError("");
    try {
      const res = await api<{ comment: Comment }>({ payload: { action: "comment", postId, parentId: comment.id, body: replyBody } });
      onMutated(list => list.map(c => c.id === comment.id ? { ...c, replies: [...(c.replies ?? []), res.comment] } : c));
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
    if (!window.confirm("Delete this comment? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "deleteComment", commentId: comment.id } });
      onMutated(list =>
        list
          .filter(c => c.id !== comment.id)
          .map(c => ({ ...c, replies: c.replies?.filter(r => r.id !== comment.id) })),
      );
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

  return (
    <div className={depth > 0 ? `ml-6 border-l-2 pl-3 sm:ml-9 sm:pl-4 ${styles.line}` : `border-t pt-3 ${styles.line}`}>
      <div className="flex items-start gap-2.5">
        <CommunityAvatar username={comment.username} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link href={`/community/u/${comment.username}`} className="font-bold hover:underline">
              {comment.displayName || `@${comment.username}`}
            </Link>
            <span className={`text-xs ${styles.muted}`}>@{comment.username}</span>
            <CommentTime value={comment.createdAt} />
            {comment.editedAt && <span className={`text-xs ${styles.muted}`}>· Edited</span>}
          </div>

          {editing ? (
            <form className="mt-2 grid gap-2" onSubmit={saveEdit}>
              <textarea className={styles.field} rows={2} required minLength={2} maxLength={1200} value={editBody} disabled={busy} onChange={e => setEditBody(e.target.value)} />
              <div className="flex gap-2">
                <button type="submit" className={styles.button} disabled={busy}>Save</button>
                <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{comment.body}</p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <button type="button" className={styles.action} aria-pressed={comment.myHelpful} disabled={busy || suspended} onClick={() => void toggleHelpful()}>
              <ThumbsUp size={13} aria-hidden="true" /> Helpful <span className="tabular-nums">{comment.helpfulCount}</span>
            </button>
            {depth === 0 && !suspended && (
              <button type="button" className={styles.action} onClick={() => { if (!viewer?.username) onRequireAuth(); else setReplyOpen(v => !v); }}>
                <CornerDownRight size={13} aria-hidden="true" /> Reply
              </button>
            )}
            {comment.canEdit && !editing && (
              <button type="button" className={styles.action} onClick={() => { setEditBody(comment.body); setEditing(true); }}>
                <Pencil size={13} aria-hidden="true" /> Edit
              </button>
            )}
            {comment.canDelete && (
              <button type="button" className={styles.action} disabled={busy} onClick={() => void removeComment()}>
                <Trash2 size={13} aria-hidden="true" /> Delete
              </button>
            )}
            {reported ? (
              <span className={`text-xs ${styles.muted}`}>Reported</span>
            ) : (
              <button type="button" className={styles.action} onClick={() => { if (!viewer?.username) onRequireAuth(); else setReportOpen(v => !v); }}>
                <Flag size={13} aria-hidden="true" /> Report
              </button>
            )}
          </div>

          {reportOpen && (
            <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={submitReport}>
              <select className={styles.field} required value={reportReason} onChange={e => setReportReason(e.target.value)}>
                <option value="">Choose a reason</option>
                {reportReasons.map(r => <option key={r}>{r}</option>)}
              </select>
              <button className={styles.button} disabled={busy}>Send report</button>
            </form>
          )}

          {replyOpen && (
            <form className="mt-2 grid gap-2" onSubmit={submitReply}>
              <textarea className={styles.field} rows={2} required minLength={2} maxLength={1200} placeholder={`Reply to @${comment.username}…`}
                value={replyBody} disabled={busy} onChange={e => setReplyBody(e.target.value)} />
              <div className="flex justify-end gap-2">
                <button type="button" className={styles.buttonSecondary} disabled={busy} onClick={() => setReplyOpen(false)}>Cancel</button>
                <button type="submit" className={styles.button} disabled={busy || replyBody.trim().length < 2}>Post reply</button>
              </div>
            </form>
          )}

          {error && <p role="alert" className={`mt-1 text-xs ${styles.error}`}>{error}</p>}
        </div>
      </div>

      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-3 space-y-3">
          {comment.replies.map(reply => (
            <CommentNode key={reply.id} comment={reply} postId={postId} viewer={viewer} depth={1} onRequireAuth={onRequireAuth} onMutated={onMutated} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CommentThread({
  postId,
  viewer,
  initialThread,
  onRequireAuth,
  onCountDelta,
}: {
  postId: string;
  viewer: Viewer | null;
  initialThread?: Page<Comment> | null;
  onRequireAuth: () => void;
  onCountDelta?: (delta: number) => void;
}) {
  const [thread, setThread] = useState<Page<Comment> | null>(initialThread ?? null);
  const [sort, setSort] = useState<"newest" | "oldest" | "helpful">("newest");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(!initialThread);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const suspended = Boolean(viewer?.suspendedUntil);

  async function loadComments(nextSort = sort, cursor?: string) {
    setLoading(true);
    setError("");
    try {
      const page = await api<Page<Comment>>({
        query: { view: "comments", post: postId, sort: nextSort, ...(cursor && { cursor }) },
      });
      setThread(prev => ({
        next: page.next,
        items: cursor && prev ? [...prev.items, ...page.items.filter(item => !prev.items.some(old => old.id === item.id))] : page.items,
      }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  // Initial load when no initialThread provided
  useState(() => {
    if (!initialThread) void loadComments("newest");
  });

  async function submitTopComment(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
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

  return (
    <div className="space-y-4">
      {!suspended && (
        <form onSubmit={submitTopComment} className="grid gap-2">
          <label className="grid gap-1 text-sm font-semibold">
            {viewer?.username ? "Add a comment" : "Join the discussion"}
            <textarea
              className={styles.field}
              rows={2}
              required={Boolean(viewer?.username)}
              minLength={2}
              maxLength={1200}
              placeholder={viewer?.username ? "Share relevant experience, feedback, or questions…" : "Sign in to write a comment…"}
              value={body}
              onFocus={() => { if (!viewer?.username) onRequireAuth(); }}
              onChange={e => setBody(e.target.value)}
            />
          </label>
          <div className="flex justify-end">
            {viewer?.username ? (
              <button className={styles.button} disabled={pending || body.trim().length < 2}>
                {pending ? <InfinityLoader size="xs" showLabel label="Posting…" /> : "Post reply"}
              </button>
            ) : (
              <button type="button" className={styles.button} onClick={onRequireAuth}>
                Sign in to reply
              </button>
            )}
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`text-xs font-semibold uppercase tracking-wide ${styles.muted}`}>Comments</span>
        <div className="flex gap-1" role="group" aria-label="Sort comments">
          {(["newest", "helpful", "oldest"] as const).map(value => (
            <button key={value} type="button" className={styles.action} aria-pressed={sort === value}
              onClick={() => { setSort(value); void loadComments(value); }}>
              {value === "newest" ? "Newest" : value === "helpful" ? "Most helpful" : "Oldest"}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className={`text-sm ${styles.error}`}>{error}</p>}
      {loading && !thread && (
        <div className={`grid min-h-[240px] place-items-center py-8 ${styles.muted}`}>
          <InfinityLoader size="md" layout="center" showLabel label="Loading replies…" />
        </div>
      )}
      {!loading && thread?.items.length === 0 && <p className={`text-sm ${styles.muted}`}>No replies yet. Be the first to contribute.</p>}

      <div className="space-y-3">
        {thread?.items.map(c => (
          <CommentNode
            key={c.id}
            comment={c}
            postId={postId}
            viewer={viewer}
            onRequireAuth={onRequireAuth}
            onMutated={updater => setThread(prev => prev ? { ...prev, items: updater(prev.items) } : prev)}
          />
        ))}
      </div>

      {thread?.next && (
        <button className={styles.action} type="button" disabled={loading} onClick={() => void loadComments(sort, thread.next!)}>
          {loading ? <InfinityLoader size="xs" showLabel label="Loading…" /> : "Load older replies"}
        </button>
      )}
    </div>
  );
}
