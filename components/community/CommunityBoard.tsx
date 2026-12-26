"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Globe, Info, Pencil, Search, X } from "lucide-react";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { isIntent, pillars, postIntents, type Page, type Pillar, type Post, type PostIntent, type Viewer } from "@/lib/community/shared";
import { CommunityShell } from "./CommunityShell";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

type Filter = Pillar | "all";
type Sort = "latest" | "active" | "top";
type FeedView = "home" | "mine" | "saved";

export function CommunityBoard({
  initialViewer,
  initialFeed,
  initialPillar = "all",
  initialTag = "",
  initialIntent = "",
  initialSort = "latest",
  initialView = "home",
  initialSearch = "",
  initialCompose = false,
  initialReset = false,
  initialAuth = null,
}: {
  initialViewer: Viewer | null;
  initialFeed: Page<Post>;
  initialPillar?: Filter;
  initialTag?: string;
  initialIntent?: PostIntent | "";
  initialSort?: Sort;
  initialView?: FeedView;
  initialSearch?: string;
  initialCompose?: boolean;
  initialReset?: boolean;
  initialAuth?: "signin" | "signup" | null;
}) {
  const [viewer, setViewer] = useState<Viewer | null>(initialViewer);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup" | "reset" | null>(
    initialReset ? "reset" : !initialViewer?.username && initialAuth ? initialAuth : null,
  );
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);

  const [pillar, setPillar] = useState<Filter>(initialPillar);
  const [tag, setTag] = useState(initialTag);
  const [intent, setIntent] = useState<PostIntent | "">(initialIntent);
  const [sort, setSort] = useState<Sort>(initialSort);
  const [view, setView] = useState<FeedView>(initialView);
  const [searchDraft, setSearchDraft] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);

  const [posts, setPosts] = useState<Post[]>(initialFeed.items);
  const [next, setNext] = useState<string | null>(initialFeed.next);
  const [trendingTags, setTrendingTags] = useState(initialFeed.trendingTags ?? []);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if ((view === "mine" || view === "saved") && !viewer?.username) {
      setAuthModalMode("signin");
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    setError("");
    api<Page<Post>>({
      query: {
        pillar,
        sort,
        ...(view !== "home" && { view }),
        ...(tag && { tag }),
        ...(intent && { intent }),
        ...(search && { q: search }),
      },
      signal: controller.signal,
    })
      .then(data => {
        if (controller.signal.aborted) return;
        setPosts(data.items);
        setNext(data.next);
        if (data.trendingTags) setTrendingTags(data.trendingTags);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(errorText(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [viewer?.username, view, pillar, sort, tag, intent, search, reload]);

  function updateUrl(params: Record<string, string | null>) {
    const url = new URL(window.location.href);
    for (const [key, val] of Object.entries(params)) {
      if (!val || (key === "pillar" && val === "all") || (key === "view" && val === "home")) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, val);
      }
    }
    url.searchParams.delete("reset");
    window.history.replaceState(null, "", url);
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const cleaned = searchDraft.trim();
    if (cleaned.length > 0 && cleaned.length < 2) return;
    setSearch(cleaned);
    updateUrl({ q: cleaned || null });
  }

  async function loadMore() {
    if (!next || more) return;
    setMore(true);
    setError("");
    try {
      const data = await api<Page<Post>>({
        query: {
          pillar,
          sort,
          cursor: next,
          ...(view !== "home" && { view }),
          ...(tag && { tag }),
          ...(intent && { intent }),
          ...(search && { q: search }),
        },
      });
      setPosts(prev => [...prev, ...data.items.filter(p => !prev.some(old => old.id === p.id))]);
      setNext(data.next);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setMore(false);
    }
  }

  const selectedPillar = pillars.find(p => p.id === pillar);

  return (
    <CommunityShell
      initialViewer={viewer}
      authModalMode={authModalMode}
      onCloseAuthModal={() => setAuthModalMode(null)}
      onViewerChange={nextViewer => {
        setViewer(nextViewer);
        setReload(r => r + 1);
      }}
      onRequestAuth={mode => setAuthModalMode(mode)}
    >
      {({ viewer: shellViewer, openAuth }) => (
        <>
          <header className={styles.section}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {view === "saved" ? "Saved posts" : view === "mine" ? "My posts" : "1008 Network Community"}
                  </h1>
                  <span className={styles.badge}><Globe size={12} aria-hidden="true" /> Public portal</span>
                </div>
                <p className={`mt-1 text-sm ${styles.muted}`}>
                  Connect with founders, co-founders, investors, and operators across India.
                </p>
              </div>
              <button type="button" className={styles.action} onClick={() => setGuidelinesOpen(true)}>
                <Info size={15} aria-hidden="true" /> Community guidelines
              </button>
            </div>

            {!shellViewer?.username && (
              <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${styles.line}`} style={{ background: "var(--surface)" }}>
                <p className="max-w-xl text-sm leading-relaxed">
                  <strong>Browse freely.</strong> Read discussions, explore co-founder needs, and check funding & operations threads. Create a free member account to post, reply, or save threads.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={styles.button} onClick={() => openAuth("signup")}>Join community</button>
                  <button type="button" className={styles.buttonSecondary} onClick={() => openAuth("signin")}>Sign in</button>
                </div>
              </div>
            )}

            <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={handleSearch}>
              <label className="relative min-w-[14rem] flex-1">
                <span className="sr-only">Search discussions</span>
                <Search size={16} aria-hidden="true" className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${styles.muted}`} />
                <input
                  type="search"
                  className={`${styles.field} ${styles.fieldIcon}`}
                  placeholder="Search posts, @username, #tags, city or role…"
                  maxLength={100}
                  value={searchDraft}
                  onChange={e => setSearchDraft(e.target.value)}
                />
              </label>
              <button type="submit" className={styles.buttonSecondary}>Search</button>
              {search && (
                <button type="button" className={styles.action} onClick={() => { setSearchDraft(""); setSearch(""); updateUrl({ q: null }); }}>
                  Clear search
                </button>
              )}
            </form>

            <nav aria-label="Filter discussions by topic" className="mt-3 flex flex-wrap gap-1.5">
              <button type="button" className={styles.filter} aria-pressed={pillar === "all"}
                onClick={() => { setPillar("all"); updateUrl({ pillar: null }); }}>All topics</button>
              {pillars.map(item => (
                <button key={item.id} type="button" className={styles.filter} aria-pressed={pillar === item.id}
                  onClick={() => { setPillar(item.id); updateUrl({ pillar: item.id }); }}>{item.name}</button>
              ))}
            </nav>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <span className={styles.muted}>Type:</span>
                <select className="rounded-lg border border-slate-300/60 bg-transparent px-2 py-1 text-xs font-semibold" value={intent}
                  onChange={e => {
                    const nextIntent = isIntent(e.target.value) ? e.target.value : "";
                    setIntent(nextIntent);
                    updateUrl({ intent: nextIntent || null });
                  }}>
                  <option value="">All types</option>
                  {postIntents.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
                </select>
              </label>

              {shellViewer?.username && (
                <div className="flex flex-wrap gap-1" role="group" aria-label="Feed view">
                  {(["home", "saved", "mine"] as const).map(v => (
                    <button key={v} type="button" className={styles.action} aria-pressed={view === v}
                      onClick={() => { setView(v); updateUrl({ view: v }); }}>
                      {v === "home" ? "All feed" : v === "saved" ? "Saved" : "My posts"}
                    </button>
                  ))}
                </div>
              )}

              <div className="ml-auto flex gap-1" role="group" aria-label="Sort discussions">
                {(["latest", "active", "top"] as const).map(value => (
                  <button key={value} type="button" className={styles.action} aria-pressed={sort === value}
                    onClick={() => { setSort(value); updateUrl({ sort: value }); }}>
                    {value === "latest" ? "Latest" : value === "active" ? "Active" : "Top"}
                  </button>
                ))}
              </div>
            </div>

            {trendingTags.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className={`text-xs font-semibold ${styles.muted}`}>Tags:</span>
                {tag && (
                  <button type="button" className={styles.tagLink} onClick={() => { setTag(""); updateUrl({ tag: null }); }}>
                    Clear #{tag} <X size={12} aria-hidden="true" />
                  </button>
                )}
                {trendingTags.map(item => (
                  <button key={item.tag} type="button" className={styles.tagLink} aria-pressed={tag === item.tag}
                    onClick={() => {
                      const nextTag = tag === item.tag ? "" : item.tag;
                      setTag(nextTag);
                      updateUrl({ tag: nextTag || null });
                    }}>
                    #{item.tag}
                  </button>
                ))}
              </div>
            )}
          </header>

          {view === "home" && (
            <section className={styles.section} aria-label="Create a post">
              {shellViewer?.suspendedUntil ? (
                <p role="status" className={`text-sm ${styles.muted}`}>
                  You can read discussions, but posting is paused until{" "}
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(shellViewer.suspendedUntil))} IST.
                </p>
              ) : shellViewer?.username ? (
                <PostComposer
                  username={shellViewer.username}
                  initialPillar={pillar === "all" ? "" : pillar}
                  initiallyOpen={initialCompose}
                  onPublished={() => {
                    setSort("latest");
                    setNotice("Post shared with the community.");
                    setReload(r => r + 1);
                  }}
                  onSessionLost={() => setAuthModalMode("signin")}
                />
              ) : (
                <button type="button" className={styles.composeTrigger} onClick={() => openAuth("signup")}>
                  <Pencil size={18} aria-hidden="true" />
                  <span>Start a discussion, ask for a co-founder, or post a gig brief…</span>
                  <span className={styles.button}>Sign in to post</span>
                </button>
              )}
            </section>
          )}

          <section aria-labelledby="community-feed">
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-7 ${styles.line}`}>
              <h2 id="community-feed" className="text-base font-bold tracking-tight sm:text-lg">
                {search ? `Results for “${search}”` : tag ? `#${tag}` : view === "saved" ? "Saved posts" : view === "mine" ? "Your published posts" : selectedPillar?.name ?? "Recent discussions"}
              </h2>
            </div>

            {notice && <p role="status" className={`px-4 py-3 text-sm sm:px-7 ${styles.success}`}>{notice}</p>}
            {error && (
              <div role="alert" className={styles.section}>
                <p className={`text-sm ${styles.error}`}>{error}</p>
                <button type="button" className={styles.buttonSecondary} onClick={() => setReload(r => r + 1)}>Try again</button>
              </div>
            )}

            {busy && (
              <div className={`grid min-h-[55dvh] place-items-center border-b px-6 py-12 ${styles.line} ${styles.muted}`}>
                <InfinityLoader size="lg" layout="center" showLabel label="Loading discussions…" />
              </div>
            )}
            {!busy && !error && posts.length === 0 && (
              <div className={styles.section}>
                <p className={`text-sm ${styles.muted}`}>
                  {search || tag || intent ? "No discussions matched these filters." :
                    view === "saved" ? "You haven’t saved any posts yet." :
                    view === "mine" ? "You haven’t published any posts yet." :
                    "No posts in this topic yet. Start the first discussion."}
                </p>
              </div>
            )}

            {posts.map(post => (
              <PostCard
                key={`${post.id}:${shellViewer?.id ?? "guest"}`}
                post={post}
                viewer={shellViewer}
                onHashtag={clicked => { setTag(clicked); updateUrl({ tag: clicked }); }}
                onRequireAuth={() => openAuth("signin")}
                onDeleted={deletedId => setPosts(prev => prev.filter(p => p.id !== deletedId))}
              />
            ))}

            {next && (
              <div className="px-4 py-4 sm:px-7">
                <button className={styles.buttonSecondary} type="button" disabled={more} onClick={() => void loadMore()}>
                  {more ? <InfinityLoader size="xs" showLabel label="Loading…" /> : "Load more discussions"}
                </button>
              </div>
            )}
          </section>

          {guidelinesOpen && (
            <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="guidelines-title"
              onClick={e => { if (e.target === e.currentTarget) setGuidelinesOpen(false); }}>
              <div className={styles.modalCard}>
                <button type="button" aria-label="Close guidelines" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                  onClick={() => setGuidelinesOpen(false)}><X size={18} aria-hidden="true" /></button>
                <h2 id="guidelines-title" className="text-xl font-bold text-[#0A2540]">1008 Network Community Guidelines</h2>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
                  <li><strong>1. Be specific & constructive:</strong> Share real context on ventures, hiring needs, capital readiness, or operational hurdles.</li>
                  <li><strong>2. No spam or deceptive promotion:</strong> Do not post guaranteed-return claims, registration fees to apply, or shortened phishing links.</li>
                  <li><strong>3. Protect private data:</strong> Never share personal phone numbers, client confidential records, or passwords publicly.</li>
                  <li><strong>4. Safety & moderation:</strong> Any member can report content. Moderators review queues and audit every action server-side.</li>
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </CommunityShell>
  );
}
