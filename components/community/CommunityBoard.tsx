"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { pillars, type Page, type Pillar, type Post, type PostIntent, type Viewer } from "@/lib/community/shared";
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

  const [pillar, setPillar] = useState<Filter>(initialPillar);
  const [tag, setTag] = useState(initialTag);
  const [view, setView] = useState<FeedView>(initialView);
  const [search, setSearch] = useState(initialSearch);

  const [posts, setPosts] = useState<Post[]>(initialFeed.items);
  const [next, setNext] = useState<string | null>(initialFeed.next);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    setPillar(initialPillar);
    setTag(initialTag);
    setView(initialView);
    setSearch(initialSearch);
  }, [initialPillar, initialTag, initialView, initialSearch]);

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
        sort: initialSort,
        ...(view !== "home" && { view }),
        ...(tag && { tag }),
        ...(initialIntent && { intent: initialIntent }),
        ...(search && { q: search }),
      },
      signal: controller.signal,
    })
      .then(data => {
        if (controller.signal.aborted) return;
        setPosts(data.items);
        setNext(data.next);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(errorText(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [viewer?.username, view, pillar, initialSort, tag, initialIntent, search, reload]);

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

  async function loadMore() {
    if (!next || more) return;
    setMore(true);
    setError("");
    try {
      const data = await api<Page<Post>>({
        query: {
          pillar,
          sort: initialSort,
          cursor: next,
          ...(view !== "home" && { view }),
          ...(tag && { tag }),
          ...(initialIntent && { intent: initialIntent }),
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

  const topicTabs: { id: Filter; name: string }[] = [
    { id: "all", name: "All topics" },
    ...pillars.map(item => ({ id: item.id, name: item.name })),
  ];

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
          <h1 className="sr-only">1008 Network Community Feed</h1>

          {/* X.com-style sticky Topics tab bar at top of discussion panel */}
          <div className={styles.topicBar}>
            <div role="tablist" aria-label="Community topics" className={`${styles.topicTabs} no-scrollbar`}>
              {topicTabs.map(tab => {
                const selected = pillar === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={styles.topicTab}
                    onClick={() => {
                      setPillar(tab.id);
                      updateUrl({ pillar: tab.id });
                    }}
                  >
                    <span>{tab.name}</span>
                    {selected && <span aria-hidden="true" className={styles.topicIndicator} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active sidebar/tag filter pill only when deep-linked from Saved, My posts, or #tag */}
          {(view !== "home" || tag || search) && (
            <div className={`flex flex-wrap items-center gap-2 border-b px-4 py-2 text-xs sm:px-6 ${styles.line}`}>
              {view !== "home" && (
                <button
                  type="button"
                  className={styles.tagLink}
                  onClick={() => { setView("home"); updateUrl({ view: null }); }}
                >
                  {view === "saved" ? "Saved posts" : "My posts"} <X size={12} aria-hidden="true" />
                </button>
              )}
              {tag && (
                <button
                  type="button"
                  className={styles.tagLink}
                  onClick={() => { setTag(""); updateUrl({ tag: null }); }}
                >
                  #{tag} <X size={12} aria-hidden="true" />
                </button>
              )}
              {search && (
                <button
                  type="button"
                  className={styles.tagLink}
                  onClick={() => { setSearch(""); updateUrl({ q: null }); }}
                >
                  “{search}” <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Compact X.com-style quick composer strip */}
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
                    setNotice("Post shared with the community.");
                    setReload(r => r + 1);
                  }}
                  onSessionLost={() => setAuthModalMode("signin")}
                />
              ) : (
                <button type="button" className={styles.composeTrigger} onClick={() => openAuth("signup")}>
                  <span className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: "var(--surface)" }}>
                    <Pencil size={17} aria-hidden="true" />
                  </span>
                  <span>Start a discussion, ask a question, or share an opportunity…</span>
                  <span className={`${styles.button} rounded-full px-5 min-h-[36px]`}>Post</span>
                </button>
              )}
            </section>
          )}

          {/* Discussions feed below */}
          <section aria-label="Community discussions">
            {notice && <p role="status" className={`border-b px-4 py-3 text-sm sm:px-6 ${styles.line} ${styles.success}`}>{notice}</p>}
            {error && (
              <div role="alert" className={styles.section}>
                <p className={`text-sm ${styles.error}`}>{error}</p>
                <button type="button" className={`${styles.buttonSecondary} mt-2`} onClick={() => setReload(r => r + 1)}>Try again</button>
              </div>
            )}

            {busy && (
              <div role="status" aria-live="polite">
                <div className={`grid min-h-[38dvh] place-items-center border-b px-6 py-10 ${styles.line} ${styles.muted}`}>
                  <InfinityLoader size="lg" layout="center" showLabel label="Loading posts…" />
                </div>
                {[0, 1].map(idx => (
                  <div key={idx} className={styles.section} aria-hidden="true">
                    <div className="flex items-start gap-3">
                      <div className={`${styles.avatar} ${styles.skeletonBar}`} />
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className={`${styles.skeletonBar} h-3.5 w-44`} />
                        <div className={`${styles.skeletonBar} h-4 w-3/4`} />
                        <div className={`${styles.skeletonBar} h-3.5 w-full`} />
                        <div className={`${styles.skeletonBar} h-3.5 w-2/3`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!busy && !error && posts.length === 0 && (
              <div className={styles.section}>
                <p className={`text-sm ${styles.muted}`}>
                  {search || tag ? "No discussions matched these filters." :
                    view === "saved" ? "You haven’t saved any posts yet." :
                    view === "mine" ? "You haven’t published any posts yet." :
                    "No posts in this topic yet. Start the first discussion."}
                </p>
              </div>
            )}

            {!busy && posts.map(post => (
              <PostCard
                key={`${post.id}:${shellViewer?.id ?? "guest"}`}
                post={post}
                viewer={shellViewer}
                onHashtag={clicked => { setTag(clicked); updateUrl({ tag: clicked }); }}
                onRequireAuth={() => openAuth("signin")}
                onDeleted={deletedId => setPosts(prev => prev.filter(p => p.id !== deletedId))}
              />
            ))}

            {more && (
              <div className={styles.section} role="status" aria-live="polite">
                <div className="flex items-center justify-center py-4">
                  <InfinityLoader size="md" layout="center" showLabel label="Loading more posts…" />
                </div>
              </div>
            )}

            {next && !busy && (
              <div className="px-4 py-4 sm:px-6">
                <button className={styles.buttonSecondary} type="button" disabled={more} onClick={() => void loadMore()}>
                  {more ? <InfinityLoader size="xs" showLabel label="Loading posts…" /> : "Load more discussions"}
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </CommunityShell>
  );
}
