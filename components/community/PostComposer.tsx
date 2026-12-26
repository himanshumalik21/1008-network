"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, Globe, Hash, LockKeyhole, SlidersHorizontal, X, Pencil } from "lucide-react";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  isIntent, isPillar, isVisibility, parseHashtags, pillars, postIntents, postLimits,
  type Pillar, type Post, type PostIntent, type PostVisibility,
} from "@/lib/community/shared";
import { api, ApiError, errorText } from "./client";
import { CommunityAvatar } from "./CommunityAvatar";
import styles from "./CommunityFeed.module.css";

const DRAFT_KEY = "1008-community-draft-v1";

export function PostComposer({
  username,
  initialPillar,
  editingPost,
  initiallyOpen = false,
  onPublished,
  onSaved,
  onCancel,
  onSessionLost,
}: {
  username: string;
  initialPillar?: Pillar | "";
  editingPost?: Post;
  initiallyOpen?: boolean;
  onPublished?: () => void;
  onSaved?: (updated: Partial<Post>) => void;
  onCancel?: () => void;
  onSessionLost?: () => void;
}) {
  const isEdit = Boolean(editingPost);
  const [open, setOpen] = useState(initiallyOpen || isEdit);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [showDetails, setShowDetails] = useState(Boolean(editingPost?.location || editingPost?.roleLabel || editingPost?.skills?.length || (editingPost && editingPost.intent !== "DISCUSSION")));

  const [pillar, setPillar] = useState<Pillar | "">(editingPost?.pillar ?? initialPillar ?? "");
  const [title, setTitle] = useState(editingPost?.title ?? "");
  const [body, setBody] = useState(editingPost?.body ?? "");
  const [hashtags, setHashtags] = useState<string[]>(editingPost?.hashtags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [intent, setIntent] = useState<PostIntent>(editingPost?.intent ?? "DISCUSSION");
  const [visibility, setVisibility] = useState<PostVisibility>(editingPost?.visibility ?? "PUBLIC");
  const [location, setLocation] = useState(editingPost?.location ?? "");
  const [roleLabel, setRoleLabel] = useState(editingPost?.roleLabel ?? "");
  const [skillsText, setSkillsText] = useState((editingPost?.skills ?? []).join(", "));

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEdit) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<{
        pillar: string; title: string; body: string; hashtags: string[]; intent: string; location: string; roleLabel: string; skillsText: string;
      }>;
      if (parsed.title) setTitle(parsed.title);
      if (parsed.body) setBody(parsed.body);
      if (isPillar(parsed.pillar)) setPillar(parsed.pillar);
      if (Array.isArray(parsed.hashtags)) setHashtags(parsed.hashtags.slice(0, postLimits.tagCount));
      if (isIntent(parsed.intent)) setIntent(parsed.intent);
      if (parsed.location) setLocation(parsed.location);
      if (parsed.roleLabel) setRoleLabel(parsed.roleLabel);
      if (parsed.skillsText) setSkillsText(parsed.skillsText);
    } catch {
      // Ignore draft parse error
    }
  }, [isEdit]);

  useEffect(() => {
    if (isEdit) return;
    try {
      if (!title && !body && hashtags.length === 0) {
        localStorage.removeItem(DRAFT_KEY);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ pillar, title, body, hashtags, intent, location, roleLabel, skillsText }));
      }
    } catch {
      // Optional localStorage
    }
  }, [isEdit, pillar, title, body, hashtags, intent, location, roleLabel, skillsText]);

  useEffect(() => {
    if (open && tab === "write") titleRef.current?.focus();
  }, [open, tab]);

  function mergedHashtags() {
    return parseHashtags([...hashtags, tagInput].join(" "));
  }

  function addHashtags() {
    const next = mergedHashtags();
    if (!next) {
      setError("Use up to five hashtags with letters, numbers or underscores (max 24 chars each).");
      return;
    }
    setHashtags(next);
    setTagInput("");
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pillar || busy) {
      if (!pillar) setError("Choose a community topic first.");
      return;
    }
    const finalTags = mergedHashtags();
    if (!finalTags) {
      setError("Use up to five hashtags with letters, numbers or underscores (max 24 chars each).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const payload = {
        action: isEdit ? "editPost" : "post",
        ...(isEdit && editingPost && { postId: editingPost.id }),
        pillar,
        title,
        body,
        hashtags: finalTags.join(" "),
        intent,
        visibility,
        location,
        roleLabel,
        skills: skillsText,
      };
      await api({ payload });
      if (isEdit && onSaved) {
        onSaved({
          pillar,
          title,
          body,
          hashtags: finalTags,
          intent,
          visibility,
          location: location.trim() || null,
          roleLabel: roleLabel.trim() || null,
          skills: skillsText.split(",").map(s => s.trim()).filter(Boolean),
          editedAt: new Date().toISOString(),
        });
      } else {
        setTitle("");
        setBody("");
        setHashtags([]);
        setTagInput("");
        setLocation("");
        setRoleLabel("");
        setSkillsText("");
        setIntent("DISCUSSION");
        try { localStorage.removeItem(DRAFT_KEY); } catch { /* Optional */ }
        setOpen(false);
        onPublished?.();
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onSessionLost?.();
      else setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className={styles.composeTrigger} onClick={() => setOpen(true)}>
        <CommunityAvatar username={username} />
        <span>{title || body ? "Continue your saved draft…" : "Start a discussion"}</span>
        <span className={`${styles.button} rounded-full min-w-[104px] px-7 min-h-[38px]`}>Post</span>
      </button>
    );
  }

  const topicName = pillars.find(p => p.id === pillar)?.name ?? "Topic not selected";
  const intentLabel = postIntents.find(i => i.id === intent)?.label ?? "Discussion";

  return (
    <form className={styles.composeEditor} onSubmit={submit}>
      <div className="flex flex-wrap items-center gap-2">
        <CommunityAvatar username={username} />
        <span className="min-w-0 grow truncate text-sm font-bold">@{username}</span>

        <CustomSelect
          ariaLabel="Topic"
          value={pillar}
          placeholder="Choose a topic *"
          disabled={busy}
          variant="pill"
          className="w-[215px]"
          options={pillars.map(item => ({ value: item.id, label: item.name }))}
          onChange={val => setPillar(isPillar(val) ? val : "")}
        />

        <button type="button" aria-label="Close composer" className={styles.action} disabled={busy}
          onClick={() => { if (isEdit) onCancel?.(); else setOpen(false); }}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1" role="tablist" aria-label="Composer mode">
          <button type="button" role="tab" aria-selected={tab === "write"} className={styles.filter} onClick={() => setTab("write")}>
            <Pencil size={14} aria-hidden="true" /> Write
          </button>
          <button type="button" role="tab" aria-selected={tab === "preview"} className={styles.filter} onClick={() => setTab("preview")}>
            <Eye size={14} aria-hidden="true" /> Preview
          </button>
        </div>

        <button type="button" className={styles.action} aria-expanded={showDetails} onClick={() => setShowDetails(v => !v)}>
          <SlidersHorizontal size={14} aria-hidden="true" /> {showDetails ? "Hide details" : "Add location, role & visibility"}
        </button>
      </div>

      {showDetails && (
        <div className={`mt-3 grid gap-3.5 rounded-2xl border p-4 sm:grid-cols-2 ${styles.line}`} style={{ background: "var(--surface)" }}>
          <div className="grid gap-1.5">
            <label htmlFor="composer-intent" className={`text-xs font-semibold ${styles.muted}`}>Post type</label>
            <CustomSelect
              id="composer-intent"
              ariaLabel="Post type"
              value={intent}
              disabled={busy}
              variant="field"
              options={postIntents.map(item => ({ value: item.id, label: item.label }))}
              onChange={val => setIntent(isIntent(val) ? val : "DISCUSSION")}
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="composer-visibility" className={`text-xs font-semibold ${styles.muted}`}>Visibility</label>
            <CustomSelect
              id="composer-visibility"
              ariaLabel="Visibility"
              value={visibility}
              disabled={busy}
              variant="field"
              options={[
                { value: "PUBLIC", label: "Public (all & search)" },
                { value: "MEMBERS_ONLY", label: "Members only" },
              ]}
              onChange={val => setVisibility(isVisibility(val) ? val : "PUBLIC")}
            />
          </div>
          <label className={`grid gap-1.5 text-xs font-semibold ${styles.muted}`}>
            <span>City / Region (optional)</span>
            <input
              className={`${styles.field} h-11 text-sm`}
              placeholder="e.g. Bengaluru, Remote India"
              maxLength={80}
              value={location}
              disabled={busy}
              onChange={e => setLocation(e.target.value)}
            />
          </label>
          <label className={`grid gap-1.5 text-xs font-semibold ${styles.muted}`}>
            <span>Role / Stage focus (optional)</span>
            <input
              className={`${styles.field} h-11 text-sm`}
              placeholder="e.g. Technical Co-Founder, Seed"
              maxLength={80}
              value={roleLabel}
              disabled={busy}
              onChange={e => setRoleLabel(e.target.value)}
            />
          </label>
          <label className={`grid gap-1.5 text-xs font-semibold sm:col-span-2 ${styles.muted}`}>
            <span>Skills / Domain tags (comma-separated, optional)</span>
            <input
              className={`${styles.field} h-11 text-sm`}
              placeholder="e.g. Next.js, B2B Sales, Supply Chain"
              value={skillsText}
              disabled={busy}
              onChange={e => setSkillsText(e.target.value)}
            />
          </label>
        </div>
      )}

      {tab === "write" ? (
        <div className={styles.composeFields}>
          <label className="block">
            <span className="sr-only">Title</span>
            <input ref={titleRef} className={styles.titleField} placeholder="Clear, specific headline…" required
              minLength={postLimits.titleMin} maxLength={postLimits.titleMax} disabled={busy}
              value={title} onChange={e => setTitle(e.target.value)} />
          </label>
          <label className="block">
            <span className="sr-only">Post text</span>
            <textarea className={styles.bodyField} rows={4} placeholder="Share context, what you're building or looking for, and any questions for members…" required
              minLength={postLimits.bodyMin} maxLength={postLimits.bodyMax} disabled={busy}
              value={body} onChange={e => setBody(e.target.value)} />
          </label>
          <p className={`flex flex-wrap justify-between gap-2 text-xs tabular-nums ${styles.muted}`}>
            <span>{isEdit ? "Editing post" : "Draft saved locally"} · Posts stay live for 45 days before auto-removal</span>
            <span className="flex gap-3">
              <span>Title {title.length}/{postLimits.titleMax}</span>
              <span>Text {body.length}/{postLimits.bodyMax.toLocaleString("en-US")}</span>
            </span>
          </p>
        </div>
      ) : (
        <div className={`mt-3 rounded-xl border p-4 ${styles.line}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={styles.pillar}>{topicName}</span>
            <span className={styles.badge}>{intentLabel}</span>
            <span className={styles.badge}>
              {visibility === "PUBLIC" ? <><Globe size={12} aria-hidden="true" /> Public</> : <><LockKeyhole size={12} aria-hidden="true" /> Members only</>}
            </span>
            {location.trim() && <span className={styles.badge}>{location.trim()}</span>}
          </div>
          <h3 className="mt-2.5 text-lg font-bold">{title.trim() || "(Untitled post)"}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{body.trim() || "(Write your post body in Write mode to preview it here.)"}</p>
        </div>
      )}

      {hashtags.length > 0 && (
        <ul aria-label="Added hashtags" className="mt-3 flex flex-wrap gap-2">
          {hashtags.map(tag => (
            <li key={tag}>
              <button type="button" className={styles.tagLink} aria-label={`Remove #${tag}`} disabled={busy}
                onClick={() => { setHashtags(prev => prev.filter(v => v !== tag)); setError(""); }}>
                #{tag} <X size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={styles.tagField}>
          <Hash size={15} aria-hidden="true" />
          <span className="sr-only">Add hashtags</span>
          <input placeholder="Add #hashtags" maxLength={160} value={tagInput} disabled={busy || hashtags.length >= postLimits.tagCount}
            onChange={e => { setTagInput(e.target.value); setError(""); }}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (tagInput.trim()) addHashtags(); } }} />
        </label>
        {tagInput.trim() && <button type="button" className={styles.action} disabled={busy} onClick={addHashtags}>Add</button>}
        <span className={`text-xs tabular-nums ${styles.muted}`}>{hashtags.length}/{postLimits.tagCount} tags</span>

        <button type="submit" className={`${styles.button} ml-auto rounded-full min-w-[136px] px-7`} disabled={busy}>
          {busy ? <InfinityLoader size="xs" showLabel label="Saving…" /> : isEdit ? "Save changes" : "Publish post"}
        </button>
      </div>
      {error && <p role="alert" className={`mt-3 text-sm ${styles.error}`}>{error}</p>}
    </form>
  );
}
