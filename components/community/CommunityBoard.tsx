"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, BookOpen, Briefcase, Coins, LockKeyhole, Plus, Settings2, Users } from "lucide-react";
import Link from "next/link";
import { pillars, type Page, type Pillar, type Post, type Viewer } from "@/lib/community/shared";
import { AccountForm } from "./AccountForm";
import { Moderation } from "./Moderation";
import { PostCard } from "./PostCard";
import { api, ApiError, errorText, input, panel, primary, secondary } from "./client";

const icons = { network: Users, capital: Coins, studio: Settings2, gigs: Briefcase };
type Sort = "relevant" | "latest";

export function CommunityBoard({ initialPillar, initialCompose, initialAccount }: {
  initialPillar: Pillar;
  initialCompose: boolean;
  initialAccount: boolean;
}) {
  const [pillar, setPillar] = useState(initialPillar);
  const [sort, setSort] = useState<Sort>("relevant");
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [accountOpen, setAccountOpen] = useState(initialAccount || initialCompose);
  const [composeOpen, setComposeOpen] = useState(initialCompose);
  const [modOpen, setModOpen] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [composeError, setComposeError] = useState("");
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const accountArea = useRef<HTMLDivElement>(null);
  const composeArea = useRef<HTMLDivElement>(null);
  const activeFeed = useRef("");
  const selected = pillars.find(item => item.id === pillar)!;

  const memberUsername = viewer?.username;

  useEffect(() => {
    const controller = new AbortController();
    setSessionLoading(true);
    setSessionError("");
    api<{ viewer: Viewer | null }>({ query: { view: "session" }, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setViewer(data.viewer); })
      .catch(error => { if (!controller.signal.aborted) setSessionError(errorText(error)); })
      .finally(() => { if (!controller.signal.aborted) setSessionLoading(false); });

    return () => controller.abort();
  }, [sessionAttempt]);

  useEffect(() => {
    if (!memberUsername) return;
    const controller = new AbortController();
    activeFeed.current = `${pillar}:${sort}:${reload}`;
    setBusy(true);
    setPosts([]);
    setNext(null);
    setMore(false);
    setError("");
    api<Page<Post>>({ query: { pillar, sort }, signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return;
      setPosts(data.items);
      setNext(data.next);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        setViewer(null);
        setModOpen(false);
      } else {
        setError(errorText(error));
      }
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => controller.abort();
  }, [memberUsername, pillar, sort, reload]);

  function switchPillar(value: Pillar) {
    if (value === pillar) return;
    activeFeed.current = "";
    setPillar(value);
    setComposeError("");
    setNotice("");
    const url = new URL(window.location.href);
    url.searchParams.set("pillar", value);
    window.history.replaceState(null, "", url);
  }

  function showAccount() {
    setAccountOpen(true);
    requestAnimationFrame(() => accountArea.current?.scrollIntoView({ block: "start" }));
  }

  function startPost() {
    setComposeOpen(true);
    if (!viewer?.username) return showAccount();
    requestAnimationFrame(() => composeArea.current?.scrollIntoView({ block: "start" }));
  }

  function changeViewer(account: Viewer | null) {
    activeFeed.current = "";
    setViewer(account);
    if (!account) {
      setPosts([]);
      setNext(null);
      setModOpen(false);
    }
    if (account?.username && composeOpen) requestAnimationFrame(() => composeArea.current?.scrollIntoView({ block: "start" }));
    setReload(revision => revision + 1);
  }

  async function loadMore() {
    if (!next) return;
    const request = activeFeed.current;
    setMore(true);
    setError("");
    try {
      const response = await api<Page<Post>>({ query: { pillar, sort, cursor: next } });
      if (activeFeed.current !== request) return;
      setPosts(previous => [...previous, ...response.items.filter(post => !previous.some(item => item.id === post.id))]);
      setNext(response.next);
    } catch (error) {
      if (activeFeed.current === request) {
        if (error instanceof ApiError && error.status === 401) changeViewer(null);
        else setError(errorText(error));
      }
    } finally {
      if (activeFeed.current === request) setMore(false);
    }
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setComposeError("");
    setNotice("");
    try {
      await api({ payload: { action: "post", pillar, title, body } });
      setTitle("");
      setBody("");
      setComposeOpen(false);
      setNotice(`Post shared with members in ${selected.name}.`);
      setReload(revision => revision + 1);
    } catch (error) {
      setComposeError(errorText(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 pt-24 text-[#0A2540] sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="relative overflow-hidden rounded-3xl bg-[#0A2540] px-5 py-7 text-white sm:px-8 sm:py-9">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#4338CA,transparent_62%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                <LockKeyhole size={13} aria-hidden="true" /> Members only
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">1008 Community</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">Discuss co-founders, funding, operations, and project work with verified members.</p>
            </div>
            {memberUsername && <div className="flex flex-wrap gap-2">
              <button className={`${secondary} border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white`} type="button" onClick={showAccount}>
                @{memberUsername}
              </button>
              <button className={`${secondary} border-white`} type="button" disabled={Boolean(viewer?.suspendedUntil)} onClick={startPost}>
                <Plus size={18} aria-hidden="true" /> Create post
              </button>
            </div>}
          </div>
        </header>

        {sessionLoading ? <p role="status" className={`${panel} mt-5 text-sm text-slate-600`}>Checking membership…</p> : sessionError ? (
          <div role="alert" className={`${panel} mt-5`}>
            <p className="text-sm text-red-800">{sessionError}</p>
            <button className={`${secondary} mt-3`} type="button" onClick={() => setSessionAttempt(attempt => attempt + 1)}>Try again</button>
          </div>
        ) : !memberUsername ? (
          <div className="mx-auto mt-5 max-w-xl space-y-3">
            <p className="text-sm text-slate-700">Sign in and choose a username to read the discussion board.</p>
            <AccountForm viewer={viewer} onChange={changeViewer} />
          </div>
        ) : <div className="mt-5 grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside>
            <nav aria-label="Community pillars" className="grid grid-cols-2 gap-2 lg:sticky lg:top-24 lg:grid-cols-1">
              {pillars.map(item => {
                const Icon = icons[item.id];
                return <button key={item.id} type="button" aria-pressed={pillar === item.id}
                  disabled={submitting} onClick={() => switchPillar(item.id)}
                  className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-indigo-50 aria-pressed:border-indigo-400 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-900 sm:text-sm">
                  <Icon size={17} className="shrink-0" aria-hidden="true" /> {item.name}
                </button>;
              })}
              <Link className="col-span-2 hidden min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:text-indigo-800 lg:col-span-1 lg:inline-flex" href="/knowledge">
                <BookOpen size={16} aria-hidden="true" /> Playbook <ArrowUpRight className="ml-auto" size={14} aria-hidden="true" />
              </Link>
            </nav>
          </aside>

          <div className="min-w-0 space-y-4">
            <div ref={accountArea} className="scroll-mt-24" hidden={!accountOpen && (!viewer || Boolean(viewer.username))}>
              {(accountOpen || (viewer && !viewer.username)) && <AccountForm viewer={viewer} onChange={changeViewer} />}
            </div>
            {viewer?.suspendedUntil && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              This account can read discussions. Posting and interactions are paused until {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(viewer.suspendedUntil))} IST.
            </p>}
            {viewer?.moderator && viewer.username && !viewer.suspendedUntil && <>
              <button className={secondary} type="button" aria-expanded={modOpen} onClick={() => setModOpen(!modOpen)}>Moderation queue</button>
              {modOpen && <Moderation onWebsitePosts={() => setReload(value => value + 1)} />}
            </>}
            {composeOpen && viewer?.username && !viewer.suspendedUntil && <div ref={composeArea} className={`scroll-mt-24 ${panel}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Post in {selected.name}</h2>
                <button type="button" className={secondary} disabled={submitting} onClick={() => setComposeOpen(false)}>Close</button>
              </div>
              <p className="mt-2 text-sm text-slate-600">Your post is visible to verified members. Keep it on topic, use plain text, and leave out links and confidential details.</p>
              <form className="mt-4 grid gap-4" onSubmit={publish}>
                <label className="grid gap-1.5 text-sm font-semibold">Title
                  <input className={input} required minLength={8} maxLength={110} value={title} onChange={event => setTitle(event.target.value)} />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold">Post
                  <textarea className={input} rows={5} required minLength={20} maxLength={2000} value={body} onChange={event => setBody(event.target.value)} />
                  <span className="text-xs font-normal text-slate-600">{body.length}/2,000</span>
                </label>
                {composeError && <p role="alert" className="text-sm text-red-800">{composeError}</p>}
                <button className={`${primary} justify-self-start`} disabled={submitting}>{submitting ? "Sharing…" : "Share with members"}</button>
              </form>
            </div>}
            <section aria-labelledby="community-feed" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="community-feed" className="text-xl font-bold tracking-tight sm:text-2xl">{selected.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{selected.description}</p>
                </div>
                <div className="flex flex-wrap gap-1" aria-label="Sort discussions">
                  {(["relevant", "latest"] as const).map(value => <button key={value} className={`${secondary} aria-pressed:border-indigo-400 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800`} aria-pressed={value === sort} type="button"
                    onClick={() => { if (value !== sort) { activeFeed.current = ""; setSort(value); } }}>{value === "relevant" ? "Relevant" : "Latest"}</button>)}
                </div>
              </div>
              {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
              {error && <div role="alert" className={panel}>
                <p className="text-sm text-red-800">{error}</p>
                <button type="button" className={`${secondary} mt-2`} onClick={() => setReload(value => value + 1)}>Try again</button>
              </div>}
              {busy && <p role="status" className={`${panel} text-sm text-slate-600`}>Loading discussions…</p>}
              {!busy && !error && posts.length === 0 && <div className={panel}>
                <p className="text-sm text-slate-600">No discussions in this pillar yet.</p>
                <button type="button" className={`${primary} mt-3`} disabled={Boolean(viewer?.suspendedUntil)} onClick={startPost}>Start the conversation</button>
              </div>}
              {posts.map(post => <PostCard key={`${post.id}:${viewer?.username ?? ""}`} post={post} viewer={viewer} requireAccount={showAccount} />)}
              {next && <button type="button" className={secondary} disabled={more} onClick={() => void loadMore()}>{more ? "Loading…" : "More posts"}</button>}
            </section>
          </div>
        </div>}
      </div>
    </div>
  );
}
