"use client";

import { useState, type FormEvent } from "react";
import { Flag, HeartHandshake, Lightbulb, MessageSquare, Star } from "lucide-react";
import { pillars, reactions, reportReasons, type Comment, type Page, type Post, type Reaction } from "@/lib/community/shared";
import { api, errorText } from "./client";
import { CommunityAvatar } from "./CommunityAvatar";
import styles from "./CommunityFeed.module.css";

const relative = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const fullDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const reactionIcons = { helpful: Lightbulb, interested: Star, support: HeartHandshake };

function PostTime({ value }: { value: string }) {
  const date = new Date(value);
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  const unit = seconds >= 86_400 ? "day" : seconds >= 3_600 ? "hour" : "minute";
  const scale = unit === "day" ? 86_400 : unit === "hour" ? 3_600 : 60;
  const label = seconds < 60 ? "Just now" : relative.format(-Math.floor(seconds / scale), unit);
  return <time dateTime={value} title={fullDate.format(date)} className={`text-xs ${styles.muted}`}>{label}</time>;
}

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

  if (sent) return <span role="status" className={`text-xs ${styles.muted}`}>Report sent</span>;
  return (
    <div>
      <button type="button" className={styles.action} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Flag size={14} aria-hidden="true" /> Report
      </button>
      {open && <form className="mt-1 flex flex-wrap items-end gap-2" onSubmit={report}>
        <label className="grid gap-1 text-xs font-medium">Reason
          <select className={styles.field} required value={reason} onChange={event => setReason(event.target.value)}>
            <option value="">Choose a reason</option>
            {reportReasons.map(reason => <option key={reason}>{reason}</option>)}
          </select>
        </label>
        <button className={styles.action} disabled={busy}>Send report</button>
        {error && <p role="alert" className={`w-full text-sm ${styles.error}`}>{error}</p>}
      </form>}
    </div>
  );
}

export function PostCard({ post, suspended, onHashtag }: { post: Post; suspended: boolean; onHashtag: (tag: string) => void }) {
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<Page<Comment> | null>(null);
  const [body, setBody] = useState("");
  const [added, setAdded] = useState(0);
  const [reaction, setReaction] = useState<Pick<Post, "counts" | "myReaction"> | null>(null);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const available = !suspended;
  const topic = pillars.find(pillar => pillar.id === post.pillar);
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
    <article className={styles.section} aria-labelledby={`post-${post.id}`}>
      <div className="flex items-start gap-3">
        <CommunityAvatar username={post.username} official={post.official} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-all text-sm font-bold">{post.official ? "1008 Network" : `@${post.username}`}</span>
            {post.official && <span className={`text-xs ${styles.muted}`}>@{post.username}</span>}
            <span aria-hidden="true" className={styles.muted}>·</span>
            <PostTime value={post.createdAt} />
          </div>
          {topic && <span className={`${styles.pillar} mt-2`}>{topic.name}</span>}
        </div>
      </div>

      <div className="mt-3 sm:pl-[52px]">
        <h3 id={`post-${post.id}`} className="break-words text-lg font-bold leading-snug tracking-tight sm:text-xl">{post.title}</h3>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed sm:text-base">{post.body}</p>
        {post.source && <p className={`mt-3 text-xs ${styles.muted}`}>
          Source · <a className="underline underline-offset-2" href={post.source.url} target="_blank" rel="noopener noreferrer">{post.source.name}</a> · {post.source.date}
        </p>}
        {post.hashtags.length > 0 && <ul aria-label="Hashtags" className="mt-3 flex flex-wrap gap-1.5">
          {post.hashtags.map(tag => <li key={tag}><button type="button" className={styles.tagLink} onClick={() => onHashtag(tag)}>#{tag}</button></li>)}
        </ul>}
        <div className="mt-3 flex flex-wrap items-start gap-x-1">
          <button type="button" aria-expanded={open} className={styles.action} onClick={() => { setOpen(!open); if (!open && !thread) void loadComments(); }}>
            <MessageSquare size={17} aria-hidden="true" /> Reply <span className="tabular-nums">{post.commentCount + added}</span>
          </button>
          {reactions.map(({ id, label }) => {
            const Icon = reactionIcons[id];
            return <button key={id} type="button" aria-pressed={currentReaction.myReaction === id} className={styles.action}
              disabled={pending || suspended} onClick={() => void react(id)}>
              <Icon size={16} aria-hidden="true" /> {label} <span className="tabular-nums">{currentReaction.counts[id]}</span>
            </button>;
          })}
          {available && <ReportAction postId={post.id} />}
        </div>
        {error && <p role="alert" className={`mt-2 text-sm ${styles.error}`}>{error}</p>}
        {open && <div className={`mt-3 space-y-3 border-t pt-4 ${styles.line}`}>
          {available && <form onSubmit={comment} className="grid gap-2">
            <label className="grid gap-1 text-sm font-semibold">Your reply
              <textarea className={styles.field} rows={2} required minLength={2} maxLength={800} value={body} onChange={event => setBody(event.target.value)} />
            </label>
            <button className={`${styles.button} justify-self-end`} disabled={pending || loading || body.trim().length < 2}>Post reply</button>
          </form>}
          {loading && <p role="status" className={`text-sm ${styles.muted}`}>Loading replies…</p>}
          {thread?.items.length === 0 && <p className={`text-sm ${styles.muted}`}>No replies yet.</p>}
          {thread?.items.map(comment => <div key={comment.id} className={`flex items-start gap-2.5 border-t pt-3 ${styles.line}`}>
            <CommunityAvatar username={comment.username} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="break-all text-sm font-bold">@{comment.username}</span>
                <PostTime value={comment.createdAt} />
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
              {available && <ReportAction postId={post.id} commentId={comment.id} />}
            </div>
          </div>)}
          {thread?.next && <button className={styles.action} type="button" disabled={loading} onClick={() => void loadComments(thread.next!)}>Older replies</button>}
        </div>}
      </div>
    </article>
  );
}
