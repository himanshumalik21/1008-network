"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bookmark, Check, Flag, Heart, LockKeyhole, MapPin, MessageCircle, MoreHorizontal,
  Pencil, Pin, Share2, Trash2,
} from "lucide-react";
import Link from "next/link";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { pillars, postIntents, reportReasons, type Post, type Viewer } from "@/lib/community/shared";
import { api, errorText } from "./client";
import { CommentThread } from "./CommentThread";
import { CommunityAvatar } from "./CommunityAvatar";
import { PostComposer } from "./PostComposer";
import styles from "./CommunityFeed.module.css";

const relative = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const fullDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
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

  const suspended = Boolean(viewer?.suspendedUntil);
  const topic = pillars.find(p => p.id === post.pillar);
  const intentMeta = postIntents.find(i => i.id === post.intent);
  const totalLikes = post.counts.helpful + post.counts.interested + post.counts.support;
  const liked = Boolean(post.myReaction);

  async function toggleLike() {
    if (!viewer?.username) { onRequireAuth(); return; }
    setPending(true);
    setError("");
    try {
      const result = await api<Pick<Post, "counts" | "myReaction">>({
        payload: { action: "react", postId: post.id, kind: post.myReaction ? null : "helpful" },
      });
      setPost(prev => ({ ...prev, ...result }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function toggleBookmark() {
    if (!viewer?.username) { setMenuOpen(false); onRequireAuth(); return; }
    setPending(true);
    setError("");
    try {
      const res = await api<{ bookmarked: boolean }>({ payload: { action: "bookmark", postId: post.id } });
      setPost(prev => ({ ...prev, bookmarked: res.bookmarked }));
      setMenuOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    setMenuOpen(false);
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
      setTimeout(() => {
        setCopied(false);
        setMenuOpen(false);
      }, 900);
    } catch {
      setMenuOpen(false);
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
    <article className={`${styles.section} transition-colors hover:bg-[color-mix(in_srgb,var(--surface)_35%,transparent)]`} aria-labelledby={`post-${post.id}`}>
      <div className="flex items-start gap-3">
        <CommunityAvatar username={post.username} official={post.official} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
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
            </div>

            {/* Top-right three-dots menu: Save, Share, Report (+ Edit/Delete for owner/mod) */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-label="Post options"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen(v => !v)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--surface)] ${styles.muted}`}
              >
                <MoreHorizontal size={17} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div role="menu" aria-label="Post actions" className={styles.postMenu}>
                  <button type="button" role="menuitem" disabled={pending} className={styles.postMenuItem} onClick={() => void toggleBookmark()}>
                    <Bookmark size={15} aria-hidden="true" className={post.bookmarked ? "fill-current" : undefined} />
                    <span>{post.bookmarked ? "Saved" : "Save"}</span>
                  </button>

                  <button type="button" role="menuitem" className={styles.postMenuItem} onClick={() => void copyShareLink()}>
                    {copied ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
                    <span>{copied ? "Link copied" : "Share"}</span>
                  </button>

                  {reported ? (
                    <span role="status" className={`flex items-center gap-2 px-3 py-2 text-xs font-medium ${styles.muted}`}>
                      <Flag size={14} aria-hidden="true" /> Report sent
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
                      <Flag size={15} aria-hidden="true" />
                      <span>Report</span>
                    </button>
                  )}

                  {(post.canEdit || post.canDelete) && (
                    <div className={`my-1 border-t ${styles.line}`} />
                  )}

                  {post.canEdit && (
                    <button type="button" role="menuitem" className={styles.postMenuItem} onClick={() => { setMenuOpen(false); setEditing(true); }}>
                      <Pencil size={15} aria-hidden="true" />
                      <span>Edit post</span>
                    </button>
                  )}

                  {post.canDelete && (
                    <button type="button" role="menuitem" disabled={pending} className={`${styles.postMenuItem} ${styles.error}`} onClick={() => void handleDelete()}>
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Delete post</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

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

          <div className="mt-2.5">
            <h3 id={`post-${post.id}`} className="break-words text-base font-bold leading-snug tracking-tight sm:text-[17px]">
              <Link href={`/community/post/${post.id}`} className="hover:underline">
                {post.title}
              </Link>
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
              <LinkedText text={post.body} />
            </p>

            {post.source && (
              <p className={`mt-2.5 text-xs ${styles.muted}`}>
                Source · <a className="underline underline-offset-2" href={post.source.url} target="_blank" rel="noopener noreferrer">{post.source.name}</a> · {post.source.date}
              </p>
            )}

            {(post.hashtags.length > 0 || post.skills.length > 0) && (
              <ul aria-label="Topics and skills" className="mt-2.5 flex flex-wrap gap-1.5">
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

            {/* Clean X.com-style Action Row: Like (left) & Reply */}
            <div className="-ml-2 mt-2.5 flex items-center gap-6">
              <button
                type="button"
                aria-pressed={liked}
                className={styles.action}
                disabled={pending || suspended}
                onClick={() => void toggleLike()}
              >
                <Heart size={17} aria-hidden="true" className={liked ? "fill-current" : undefined} />
                <span>Like</span>
                <span className="tabular-nums">{totalLikes}</span>
              </button>

              <button
                type="button"
                aria-expanded={commentsOpen}
                className={styles.action}
                onClick={() => setCommentsOpen(v => !v)}
              >
                <MessageCircle size={17} aria-hidden="true" />
                <span>Reply</span>
                <span className="tabular-nums">{post.commentCount}</span>
              </button>
              {pending && <InfinityLoader size="xs" label="Updating post…" />}
            </div>

            {reportOpen && (
              <form className="mt-2.5 flex flex-wrap items-center gap-2" onSubmit={handleReport}>
                <CustomSelect
                  ariaLabel="Report reason"
                  value={reportReason}
                  placeholder="Choose a report reason"
                  variant="field"
                  className="min-w-[210px] flex-1"
                  options={reportReasons.map(r => ({ value: r, label: r }))}
                  onChange={setReportReason}
                />
                <button className={styles.button} disabled={pending || !reportReason}>Send report</button>
                <button type="button" className={styles.buttonSecondary} onClick={() => setReportOpen(false)}>Cancel</button>
              </form>
            )}

            {error && <p role="alert" className={`mt-2 text-sm ${styles.error}`}>{error}</p>}

            {commentsOpen && (
              <div className={`mt-3 border-t pt-3 ${styles.line}`}>
                <CommentThread
                  postId={post.id}
                  postAuthorUsername={post.username}
                  totalCommentCount={post.commentCount}
                  viewer={viewer}
                  onRequireAuth={onRequireAuth}
                  onCountDelta={delta => setPost(prev => ({ ...prev, commentCount: Math.max(0, prev.commentCount + delta) }))}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
