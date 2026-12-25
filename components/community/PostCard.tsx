"use client";

import { useState, type FormEvent } from "react";
import { Flag, MessageSquare } from "lucide-react";
import { reactions, reportReasons, type Comment, type Page, type Post, type Reaction, type Viewer } from "@/lib/community/shared";
import { api, errorText, input, panel, primary, secondary } from "./client";

const formatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function ReportAction({ postId, commentId }: { postId: string; commentId?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function report(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api({ payload: { action: "report", postId, commentId, reason } });
      setSent(true);
      setOpen(false);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <span role="status" className="text-xs text-slate-600">Report sent</span>;
  return (
    <div>
      <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Flag size={14} aria-hidden="true" /> Report
      </button>
      {open && <form className="mt-1 flex flex-wrap items-end gap-2" onSubmit={report}>
        <label className="grid gap-1 text-xs font-medium">Reason
          <select className={input} required value={reason} onChange={event => setReason(event.target.value)}>
            <option value="">Choose a reason</option>
            {reportReasons.map(reason => <option key={reason}>{reason}</option>)}
          </select>
        </label>
        <button className={secondary} disabled={busy}>Send report</button>
        {error && <p role="alert" className="w-full text-sm text-red-800">{error}</p>}
      </form>}
    </div>
  );
}

export function PostCard({ post, viewer, requireAccount }: { post: Post; viewer: Viewer | null; requireAccount: () => void }) {
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<Page<Comment> | null>(null);
  const [body, setBody] = useState("");
  const [added, setAdded] = useState(0);
  const [reaction, setReaction] = useState<Pick<Post, "counts" | "myReaction"> | null>(null);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const available = Boolean(viewer?.username && !viewer.suspendedUntil);
  const currentReaction = reaction ?? post;

  async function loadComments(cursor?: string) {
    setLoading(true);
    setError("");
    try {
      const page = await api<Page<Comment>>({ query: { view: "comments", post: post.id, ...(cursor && { cursor }) } });
      setThread(previous => ({
        next: page.next,
        items: cursor && previous ? [...previous.items, ...page.items.filter(item => !previous.items.some(old => old.id === item.id))] : page.items,
      }));
    } catch (error) {
      setError(errorText(error));
    } finally {
      setLoading(false);
    }
  }

  async function react(kind: Reaction) {
    if (!viewer?.username) return requireAccount();
    setPending(true);
    setError("");
    try {
      const result = await api<Pick<Post, "counts" | "myReaction">>({
        payload: { action: "react", postId: post.id, kind: currentReaction.myReaction === kind ? null : kind },
      });
      setReaction(result);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
  }

  async function comment(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const result = await api<{ comment: Comment }>({ payload: { action: "comment", postId: post.id, body } });
      setThread(previous => ({ items: [result.comment, ...(previous?.items ?? [])], next: previous?.next ?? null }));
      setAdded(count => count + 1);
      setBody("");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <article className={panel} aria-labelledby={`post-${post.id}`}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 font-bold text-indigo-800">{post.official ? "1008" : post.username[0]?.toUpperCase()}</span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-indigo-900">
            {post.official ? "1008 Network" : `@${post.username}`}
            {post.official && <span className="font-normal text-slate-600">From the website</span>}
          </p>
          <time className="text-xs text-slate-600" dateTime={post.createdAt}>{formatter.format(new Date(post.createdAt))}</time>
        </div>
      </div>
      <h3 id={`post-${post.id}`} className="mt-4 break-words text-xl font-bold tracking-tight text-slate-950">{post.title}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{post.body}</p>
      <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-slate-100 pt-3">
        {reactions.map(({ id, label }) => <button key={id} type="button" aria-pressed={currentReaction.myReaction === id} className={`${secondary} aria-pressed:border-indigo-400 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800`} disabled={pending || Boolean(viewer?.suspendedUntil)} onClick={() => void react(id)}>
          {label} <span className="text-xs tabular-nums text-slate-600">{currentReaction.counts[id]}</span>
        </button>)}
        <button type="button" aria-expanded={open} className={secondary} onClick={() => { setOpen(!open); if (!open && !thread) void loadComments(); }}>
          <MessageSquare size={16} aria-hidden="true" /> Comments ({post.commentCount + added})
        </button>
        {available && <ReportAction postId={post.id} />}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
      {open && <div className="mt-3 space-y-3 border-t border-slate-200 pt-4">
        {loading && <p role="status" className="text-sm text-slate-600">Loading comments…</p>}
        {thread?.items.length === 0 && <p className="text-sm text-slate-600">No comments yet.</p>}
        {thread?.items.map(comment => <div key={comment.id} className="rounded-xl bg-slate-50 px-3 py-2">
          <p className="text-sm font-semibold text-slate-900">@{comment.username} <time className="ml-1 text-xs font-normal text-slate-600" dateTime={comment.createdAt}>{formatter.format(new Date(comment.createdAt))}</time></p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{comment.body}</p>
          {available && <ReportAction postId={post.id} commentId={comment.id} />}
        </div>)}
        {thread?.next && <button className={secondary} type="button" disabled={loading} onClick={() => void loadComments(thread.next!)}>Older comments</button>}
        {available && <form onSubmit={comment} className="grid gap-2">
          <label className="grid gap-1 text-sm font-semibold">Add a comment
            <textarea className={input} rows={2} required minLength={2} maxLength={800} value={body} onChange={event => setBody(event.target.value)} />
          </label>
          <button className={`${primary} justify-self-start`} disabled={pending || loading || body.trim().length < 2}>Post comment</button>
        </form>}
        {!viewer?.username && <button className={secondary} type="button" onClick={requireAccount}>Sign in to comment</button>}
      </div>}
    </article>
  );
}
