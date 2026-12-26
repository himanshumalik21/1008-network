"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, House, LockKeyhole, LogOut, Moon, Plus, Search, Shield, Sun } from "lucide-react";
import Link from "next/link";
import { isPillar, parseHashtags, pillars, postLimits, type Page, type Pillar, type Post, type Viewer } from "@/lib/community/shared";
import { AccountForm } from "./AccountForm";
import { AccessLayout, CommunityAccess } from "./CommunityAccess";
import { CommunityAvatar } from "./CommunityAvatar";
import { Moderation } from "./Moderation";
import { PostCard } from "./PostCard";
import { api, ApiError, errorText, secondary } from "./client";
import styles from "./CommunityFeed.module.css";

type Filter = Pillar | "all";
type Sort = "relevant" | "latest";

export function CommunityBoard({ initialPillar, initialCompose, initialReset }: {
  initialPillar: Filter;
  initialCompose: boolean;
  initialReset: boolean;
}) {
  const [pillar, setPillar] = useState<Filter>(initialPillar);
  const [postPillar, setPostPillar] = useState<Pillar | "">(isPillar(initialPillar) ? initialPillar : "");
  const [sort, setSort] = useState<Sort>("latest");
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [dark, setDark] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [modOpen, setModOpen] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [composeError, setComposeError] = useState("");
  const [signOutError, setSignOutError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState({ title: "", body: "", hashtags: "" });
  const composeTitle = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const activeFeed = useRef("");
  const username = viewer?.username;

  useEffect(() => {
    try { setDark(localStorage.getItem("1008-community-theme") === "dark"); } catch { /* Storage is optional. */ }
  }, []);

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
    if (!username) return;
    const controller = new AbortController();
    activeFeed.current = JSON.stringify([username, pillar, sort, search, reload]);
    setBusy(true);
    setPosts([]);
    setNext(null);
    setMore(false);
    setError("");
    api<Page<Post>>({ query: { pillar, sort, ...(search && { q: search }) }, signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        setPosts(data.items);
        setNext(data.next);
      }).catch(error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          setViewer(null);
          setModOpen(false);
          setSearchOpen(false);
          setSearch("");
          setSearchDraft("");
          setDraft({ title: "", body: "", hashtags: "" });
        } else setError(errorText(error));
      }).finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [username, pillar, sort, search, reload]);

  useEffect(() => {
    if (username && initialCompose) composeTitle.current?.focus();
  }, [username, initialCompose]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  function switchPillar(value: Filter) {
    if (value !== pillar) activeFeed.current = "";
    setPillar(value);
    setNotice("");
    if (isPillar(value) && !searchOpen) setPostPillar(value);
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("pillar");
    else url.searchParams.set("pillar", value);
    window.history.replaceState(null, "", url);
  }

  function home() {
    setSearchOpen(false);
    setSearch("");
    setSearchDraft("");
    switchPillar("all");
    window.scrollTo({ top: 0 });
  }

  function startPost() {
    if (searchOpen) {
      home();
      requestAnimationFrame(() => composeTitle.current?.focus());
    } else composeTitle.current?.focus();
  }

  function openSearch(phrase?: string) {
    if (!searchOpen) switchPillar("all");
    setSearchOpen(true);
    if (phrase) {
      activeFeed.current = "";
      setSearchDraft(phrase);
      setSearch(phrase);
      setReload(revision => revision + 1);
    }
    if (searchOpen) searchInput.current?.focus();
    window.scrollTo({ top: 0 });
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const term = searchDraft.trim();
    if (term.length < 2) return;
    activeFeed.current = "";
    setSearch(term);
    setReload(revision => revision + 1);
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem("1008-community-theme", next ? "dark" : "light"); } catch { /* Storage is optional. */ }
  }

  function changeViewer(account: Viewer | null) {
    activeFeed.current = "";
    setViewer(account);
    if (!account) {
      setPosts([]);
      setNext(null);
      setModOpen(false);
      setSearchOpen(false);
      setSearch("");
      setSearchDraft("");
      setNotice("");
      setComposeError("");
      setDraft({ title: "", body: "", hashtags: "" });
    }
    setReload(revision => revision + 1);
  }

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await api({ payload: { action: "signOut" } });
      changeViewer(null);
    } catch (error) {
      setSignOutError(errorText(error));
    } finally {
      setSigningOut(false);
    }
  }

  async function loadMore() {
    if (!next || more) return;
    const request = activeFeed.current;
    setMore(true);
    setError("");
    try {
      const response = await api<Page<Post>>({ query: { pillar, sort, cursor: next, ...(search && { q: search }) } });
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
    if (!postPillar || submitting) return;
    if (!parseHashtags(draft.hashtags)) {
      setComposeError("Use up to five hashtags of 24 characters each. Use letters, numbers or underscores.");
      return;
    }
    setSubmitting(true);
    setComposeError("");
    setNotice("");
    try {
      await api({ payload: { action: "post", pillar: postPillar, ...draft } });
      setDraft({ title: "", body: "", hashtags: "" });
      switchPillar(pillar === "all" ? "all" : postPillar);
      setSort("latest");
      setNotice("Post shared with the community.");
      setReload(revision => revision + 1);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) changeViewer(null);
      else setComposeError(errorText(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (sessionLoading) return <AccessLayout><p role="status" className="text-center text-sm text-slate-600">Checking membership…</p></AccessLayout>;
  if (sessionError) return (
    <AccessLayout>
      <p role="alert" className="text-sm text-red-800">{sessionError}</p>
      <button className={`${secondary} mt-3`} type="button" onClick={() => setSessionAttempt(attempt => attempt + 1)}>Try again</button>
    </AccessLayout>
  );
  if (!viewer) return <CommunityAccess initialReset={initialReset} onSignIn={changeViewer} />;
  if (!username) return <AccessLayout><AccountForm viewer={viewer} onChange={changeViewer} /></AccessLayout>;

  const selected = pillars.find(item => item.id === pillar);
  const showFeed = !searchOpen || Boolean(search);

  return (
    <div data-community-board className={styles.shell} data-theme={dark ? "dark" : "light"}>
      <div className={styles.grid}>
        <aside className={styles.side} aria-label="Community controls">
          <div>
            <Link href="/" className={styles.brand}><span>1008</span> <span>Network</span></Link>
            <nav aria-label="Community navigation" className="mt-2 flex flex-wrap gap-1.5 min-[761px]:mt-9 min-[761px]:grid">
              <button type="button" className={styles.sideAction} aria-pressed={!searchOpen} onClick={home}><House size={18} aria-hidden="true" /> Home</button>
              <button type="button" className={styles.sideAction} disabled={Boolean(viewer.suspendedUntil)} onClick={startPost}><Plus size={18} aria-hidden="true" /> Post</button>
              <button type="button" className={styles.sideAction} aria-pressed={searchOpen} onClick={() => openSearch()}><Search size={18} aria-hidden="true" /> Search</button>
              {viewer.moderator && !viewer.suspendedUntil && <button type="button" className={styles.sideAction} aria-expanded={modOpen} onClick={() => { home(); setModOpen(!modOpen); }}>
                <Shield size={18} aria-hidden="true" /> Moderation
              </button>}
            </nav>
          </div>
          <div className={`flex flex-wrap items-center gap-x-2 border-t pt-2 min-[761px]:grid min-[761px]:pt-4 ${styles.line}`}>
            <div className="flex min-w-0 items-center gap-2.5 py-2">
              <CommunityAvatar username={username} />
              <div className="min-w-0">
                <p className="break-words text-sm font-bold">{viewer.name || username}</p>
                <p className={`break-all text-xs ${styles.muted}`}>@{username}</p>
              </div>
            </div>
            <button type="button" className={styles.sideAction} aria-pressed={dark} onClick={toggleTheme}>
              {dark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />} {dark ? "Light mode" : "Dark mode"}
            </button>
            <button type="button" className={styles.sideAction} disabled={signingOut} onClick={() => void signOut()}>
              <LogOut size={17} aria-hidden="true" /> {signingOut ? "Signing out…" : "Sign out"}
            </button>
            {signOutError && <p role="alert" className={`text-sm ${styles.error}`}>{signOutError}</p>}
          </div>
        </aside>

        <div className={styles.main}>
          <header className={styles.section}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{searchOpen ? "Search discussions" : "Community"}</h1>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles.muted}`}><LockKeyhole size={14} aria-hidden="true" /> Members only</span>
            </div>
            <nav aria-label="Filter discussions by topic" className="mt-4 flex flex-wrap gap-1">
              <button type="button" className={styles.filter} aria-pressed={pillar === "all"} onClick={() => switchPillar("all")}>All topics</button>
              {pillars.map(item => <button key={item.id} type="button" className={styles.filter} aria-pressed={pillar === item.id} onClick={() => switchPillar(item.id)}>{item.name}</button>)}
            </nav>
          </header>

          {searchOpen ? (
            <section className={styles.section} aria-label="Search">
              <form className="flex flex-wrap items-end gap-2" onSubmit={submitSearch}>
                <label className="grid min-w-[12rem] flex-1 gap-1 text-sm font-semibold">Search posts
                  <input ref={searchInput} type="search" className={styles.field} required minLength={2} maxLength={100}
                    placeholder="Keyword, @username or #hashtag" value={searchDraft} onChange={event => setSearchDraft(event.target.value)} />
                </label>
                <button className={styles.button} disabled={searchDraft.trim().length < 2}><Search size={17} aria-hidden="true" /> Search</button>
              </form>
            </section>
          ) : (
            <section className={styles.section} aria-labelledby="compose-heading">
              {viewer.suspendedUntil ? <p role="status" className={`text-sm ${styles.muted}`}>
                You can read discussions. Posting is paused until {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(viewer.suspendedUntil))} IST.
              </p> : (
                <div className={styles.composer}>
                  <div className="mb-4 flex items-center gap-2.5">
                    <CommunityAvatar username={username} />
                    <div>
                      <h2 id="compose-heading" className="font-bold">Create a post</h2>
                      <p className={`text-xs ${styles.muted}`}>@{username}</p>
                    </div>
                  </div>
                  <form className="grid gap-3" onSubmit={publish}>
                    <label className="grid gap-1 text-sm font-semibold">Topic
                      <span className="relative block">
                        <select className={`${styles.field} appearance-none pr-10`} value={postPillar} required disabled={submitting} onChange={event => setPostPillar(isPillar(event.target.value) ? event.target.value : "")}>
                          <option value="">Choose a topic</option>
                          {pillars.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                        <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </span>
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">
                      <span className="flex justify-between gap-2">Title <span className={`text-xs font-normal tabular-nums ${styles.muted}`}>{draft.title.length}/{postLimits.titleMax}</span></span>
                      <input ref={composeTitle} className={styles.field} placeholder="Give your post a clear title" required minLength={postLimits.titleMin} maxLength={postLimits.titleMax} disabled={submitting}
                        value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} />
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">
                      <span className="flex justify-between gap-2">Post <span className={`text-xs font-normal tabular-nums ${styles.muted}`}>{draft.body.length}/{postLimits.bodyMax.toLocaleString("en-US")}</span></span>
                      <textarea className={`${styles.field} resize-y`} rows={3} placeholder="What are you working on or looking for?" required minLength={postLimits.bodyMin} maxLength={postLimits.bodyMax} disabled={submitting}
                        value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} />
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">Hashtags <span className="sr-only">optional, up to five</span>
                      <input className={styles.field} placeholder="#fundraising #cofounders" maxLength={160} disabled={submitting} value={draft.hashtags} onChange={event => setDraft({ ...draft, hashtags: event.target.value })} />
                    </label>
                    {composeError && <p role="alert" className={`text-sm ${styles.error}`}>{composeError}</p>}
                    <button type="submit" className={`${styles.button} justify-self-end px-6`} disabled={submitting}>{submitting ? "Posting…" : "Publish post"}</button>
                  </form>
                </div>
              )}
            </section>
          )}

          {modOpen && !searchOpen && viewer.moderator && !viewer.suspendedUntil && <div className={styles.section}>
            <Moderation onWebsitePosts={() => setReload(value => value + 1)} />
          </div>}

          {showFeed && <section aria-labelledby="community-feed">
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-8 ${styles.line}`}>
              <h2 id="community-feed" className="text-lg font-bold tracking-tight">{searchOpen ? `Results for “${search}”` : selected?.name ?? "Recent posts"}</h2>
              {!searchOpen && <div className="flex gap-1" aria-label="Sort discussions">
                {(["latest", "relevant"] as const).map(value => <button key={value} className={styles.action} aria-pressed={value === sort} type="button"
                  onClick={() => { if (value !== sort) { activeFeed.current = ""; setSort(value); } }}>{value === "latest" ? "Latest" : "Active"}</button>)}
              </div>}
            </div>
            {notice && <p role="status" className={`px-4 py-3 text-sm sm:px-8 ${styles.success}`}>{notice}</p>}
            {error && <div role="alert" className={styles.section}>
              <p className={`text-sm ${styles.error}`}>{error}</p>
              <button type="button" className={styles.action} onClick={() => setReload(value => value + 1)}>Try again</button>
            </div>}
            {busy && <p role="status" className={`${styles.section} text-sm ${styles.muted}`}>Loading posts…</p>}
            {!busy && !error && posts.length === 0 && <p className={`${styles.section} text-sm ${styles.muted}`}>
              {searchOpen ? next ? "No matches in these posts. You can search older posts below." : "No matching posts." : "No posts in this topic yet."}
            </p>}
            {posts.map(post => <PostCard key={`${post.id}:${username}`} post={post} suspended={Boolean(viewer.suspendedUntil)} onHashtag={tag => openSearch(`#${tag}`)} />)}
            {next && <div className="px-4 py-2 sm:px-8"><button className={styles.action} type="button" disabled={more} onClick={() => void loadMore()}>{more ? "Loading…" : searchOpen ? "Search older posts" : "Load more posts"}</button></div>}
          </section>}
        </div>
      </div>
    </div>
  );
}
