"use client";

import { Fragment, useState, type FormEvent } from "react";
import {
  Bookmark, Check, Flag, HeartHandshake, Lightbulb, LockKeyhole, MapPin, MessageSquare,
  Pencil, Pin, Share2, Star, Trash2,
} from "lucide-react";
import Link from "next/link";
import { pillars, postIntents, reactions, reportReasons, type Post, type Reaction, type Viewer } from "@/lib/community/shared";
import { api, errorText } from "./client";
import { CommentThread } from "./CommentThread";
import { CommunityAvatar } from "./CommunityAvatar";
import { PostComposer } from "./PostComposer";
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

function LinkedText({ text }: { text: string }) {
  const urlRegex = /(https?:\/\/[^\s<>"')\]]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, idx) => {
        if (/^https?:\/\//.test(part)) {
          return (
            <a key={idx} href={part} target="_blank" rel="ugc nofollow noopener noreferrer" className="underline underline-offset-2 hover:opacity-80">
              {part}
            </a>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

export function PostCard({
  post: initialPost,
  viewer,
  onHashtag,
  onRequireAuth,
  onDeleted,
  defaultCommentsOpen = false,
}: {
  post: Post;
  viewer: Viewer | null;
  onHashtag?: (tag: string) => void;
  onRequireAuth: () => void;
  onDeleted?: (postId: string) => void;
  defaultCommentsOpen?: boolean;
}) {
  const [post, setPost] = useState<Post>(initialPost);
  const [editing, setEditing] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const suspended = Boolean(viewer?.suspendedUntil);
  const topic = pillars.find(p => p.id === post.pillar);
  const intentMeta = postIntents.find(i => i.id === post.intent);

  async function react(kind: Reaction) {
    if (!viewer?.username) { onRequireAuth(); return; }
    setPending(true);
    setError("");
    try {
      const result = await api<Pick<Post, "counts" | "myReaction">>({
        payload: { action: "react", postId: post.id, kind: post.myReaction === kind ? null : kind },
      });
      setPost(prev => ({ ...prev, ...result }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function toggleBookmark() {
    if (!viewer?.username) { onRequireAuth(); return; }
    setPending(true);
    setError("");
    try {
      const res = await api<{ bookmarked: boolean }>({ payload: { action: "bookmark", postId: post.id } });
      setPost(prev => ({ ...prev, bookmarked: res.bookmarked }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this post? This removes the discussion from the community.")) return;
    setPending(true);
    setError("");
    try {
      await api({ payload: { action: "deletePost", postId: post.id } });
      onDeleted?.(post.id);
    } catch (err) {
      setError(errorText(err));
      setPending(false);
    }
  }

  async function handleReport(event: FormEvent) {
    event.preventDefault();
    if (!viewer?.username) { onRequireAuth(); return; }
    setPending(true);
    setError("");
    try {
      await api({ payload: { action: "report", postId: post.id, reason: reportReason } });
      setReported(true);
      setReportOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function copyShareLink() {
    const url = `${window.location.origin}/community/post/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  if (editing && viewer?.username) {
    return (
      <article className={styles.section}>
        <PostComposer
          username={viewer.username}
          editingPost={post}
          initiallyOpen
          onCancel={() => setEditing(false)}
          onSaved={patch => {
            setPost(prev => ({ ...prev, ...patch }));
            setEditing(false);
          }}
        />
      </article>
    );
  }

  return (
    <article className={styles.section} aria-labelledby={`post-${post.id}`}>
      <div className="flex items-start gap-3">
        <CommunityAvatar username={post.username} official={post.official} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/community/u/${post.username}`} className="text-sm font-bold hover:underline">
              {post.official ? "1008 Network" : post.displayName}
            </Link>
            <Link href={`/community/u/${post.username}`} className={`text-xs hover:underline ${styles.muted}`}>
              @{post.username}
            </Link>
            <span aria-hidden="true" className={styles.muted}>·</span>
            <PostTime value={post.createdAt} />
            {post.editedAt && <span className={`text-xs ${styles.muted}`}>· Edited</span>}
          </div>
          {post.authorHeadline && !post.official && (
            <p className={`mt-0.5 truncate text-xs ${styles.muted}`}>{post.authorHeadline}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {post.pinnedAt && <span className={styles.badge}><Pin size={11} aria-hidden="true" /> Pinned</span>}
            {topic && <span className={styles.pillar}>{topic.name}</span>}
            {intentMeta && post.intent !== "DISCUSSION" && <span className={styles.badge}>{intentMeta.label}</span>}
            {post.visibility === "MEMBERS_ONLY" && (
              <span className={styles.badge}><LockKeyhole size={11} aria-hidden="true" /> Members only</span>
            )}
            {post.location && (
              <span className={styles.badge}><MapPin size={11} aria-hidden="true" /> {post.location}</span>
            )}
            {post.roleLabel && <span className={styles.badge}>{post.roleLabel}</span>}
          </div>
        </div>
      </div>

      <div className="mt-3 sm:pl-[52px]">
        <h3 id={`post-${post.id}`} className="break-words text-lg font-bold leading-snug tracking-tight sm:text-xl">
          <Link href={`/community/post/${post.id}`} className="hover:underline">
            {post.title}
          </Link>
        </h3>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed sm:text-base">
          <LinkedText text={post.body} />
        </p>

        {post.source && (
          <p className={`mt-3 text-xs ${styles.muted}`}>
            Source · <a className="underline underline-offset-2" href={post.source.url} target="_blank" rel="noopener noreferrer">{post.source.name}</a> · {post.source.date}
          </p>
        )}

        {(post.hashtags.length > 0 || post.skills.length > 0) && (
          <ul aria-label="Topics and skills" className="mt-3 flex flex-wrap gap-1.5">
            {post.hashtags.map(tag => (
              <li key={tag}>
                {onHashtag ? (
                  <button type="button" className={styles.tagLink} onClick={() => onHashtag(tag)}>#{tag}</button>
                ) : (
                  <Link href={`/community?tag=${encodeURIComponent(tag)}`} className={styles.tagLink}>#{tag}</Link>
                )}
              </li>
            ))}
            {post.skills.map(skill => (
              <li key={skill} className={styles.badge}>{skill}</li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1">
          <button type="button" aria-expanded={commentsOpen} className={styles.action} onClick={() => setCommentsOpen(v => !v)}>
            <MessageSquare size={16} aria-hidden="true" /> Reply <span className="tabular-nums">{post.commentCount}</span>
          </button>

          {reactions.map(({ id, label }) => {
            const Icon = reactionIcons[id];
            return (
              <button key={id} type="button" aria-pressed={post.myReaction === id} className={styles.action}
                disabled={pending || suspended} onClick={() => void react(id)}>
                <Icon size={15} aria-hidden="true" /> {label} <span className="tabular-nums">{post.counts[id]}</span>
              </button>
            );
          })}

          <button type="button" aria-pressed={post.bookmarked} className={styles.action} disabled={pending} onClick={() => void toggleBookmark()}>
            <Bookmark size={15} aria-hidden="true" /> {post.bookmarked ? "Saved" : "Save"}
          </button>

          <button type="button" className={styles.action} onClick={() => void copyShareLink()}>
            {copied ? <><Check size={15} aria-hidden="true" /> Copied</> : <><Share2 size={15} aria-hidden="true" /> Share</>}
          </button>

          {post.canEdit && (
            <button type="button" className={styles.action} onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> Edit
            </button>
          )}
          {post.canDelete && (
            <button type="button" className={styles.action} disabled={pending} onClick={() => void handleDelete()}>
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          )}

          {reported ? (
            <span role="status" className={`px-2 text-xs ${styles.muted}`}>Report sent</span>
          ) : (
            <button type="button" className={styles.action} aria-expanded={reportOpen}
              onClick={() => { if (!viewer?.username) onRequireAuth(); else setReportOpen(v => !v); }}>
              <Flag size={14} aria-hidden="true" /> Report
            </button>
          )}
        </div>

        {reportOpen && (
          <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={handleReport}>
            <select className={styles.field} required value={reportReason} onChange={e => setReportReason(e.target.value)}>
              <option value="">Choose a report reason</option>
              {reportReasons.map(r => <option key={r}>{r}</option>)}
            </select>
            <button className={styles.button} disabled={pending}>Send report</button>
          </form>
        )}

        {error && <p role="alert" className={`mt-2 text-sm ${styles.error}`}>{error}</p>}

        {commentsOpen && (
          <div className={`mt-4 border-t pt-4 ${styles.line}`}>
            <CommentThread
              postId={post.id}
              viewer={viewer}
              onRequireAuth={onRequireAuth}
              onCountDelta={delta => setPost(prev => ({ ...prev, commentCount: Math.max(0, prev.commentCount + delta) }))}
            />
          </div>
        )}
      </div>
    </article>
  );
}
