"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Bell, Bookmark, FileText, House, LogIn, LogOut, Search, Settings, Shield, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { Logo } from "@/components/brand/Logo";
import type { Viewer } from "@/lib/community/shared";
import { saveRememberedProfile } from "@/lib/community/rememberedProfile";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useTheme } from "@/components/theme/ThemeProvider";
import { AccountForm } from "./AccountForm";
import { CommunityAccess } from "./CommunityAccess";
import { CommunityAvatar } from "./CommunityAvatar";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

type AuthMode = "signin" | "signup" | "reset";

function SidebarSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQ = searchParams.get("q") ?? "";
  const [draft, setDraft] = useState(currentQ);

  useEffect(() => {
    setDraft(currentQ);
  }, [currentQ]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = draft.trim();
    if (cleaned.length === 1) return;
    const params = new URLSearchParams(pathname === "/community" ? searchParams.toString() : "");
    params.delete("reset");
    params.delete("cursor");
    if (cleaned) params.set("q", cleaned);
    else params.delete("q");
    const qs = params.toString();
    router.push(qs ? `/community?${qs}` : "/community");
  }

  function clear() {
    setDraft("");
    const params = new URLSearchParams(pathname === "/community" ? searchParams.toString() : "");
    params.delete("q");
    const qs = params.toString();
    router.push(qs ? `/community?${qs}` : "/community");
  }

  return (
    <form role="search" onSubmit={onSubmit} className={styles.sideSearchWrap}>
      <Search size={14} aria-hidden="true" className={styles.sideSearchIcon} />
      <input
        type="text"
        inputMode="search"
        aria-label="Search community"
        placeholder="Search…"
        maxLength={100}
        value={draft}
        onChange={e => setDraft(e.target.value)}
        className={styles.sideSearchInput}
      />
      {draft && (
        <button type="button" aria-label="Clear search" onClick={clear} className={styles.sideSearchClear}>
          <X size={13} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

export function CommunityShell({
  initialViewer,
  children,
  authModalMode,
  onCloseAuthModal,
  onViewerChange,
  onRequestAuth,
}: {
  initialViewer: Viewer | null;
  children: (ctx: {
    viewer: Viewer | null;
    openAuth: (mode?: AuthMode) => void;
    setViewer: (v: Viewer | null) => void;
    refreshViewer: () => Promise<void>;
  }) => ReactNode;
  authModalMode?: AuthMode | null;
  onCloseAuthModal?: () => void;
  onViewerChange?: (viewer: Viewer | null) => void;
  onRequestAuth?: (mode: AuthMode) => void;
}) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [viewer, setViewerState] = useState<Viewer | null>(initialViewer);
  const [internalAuthMode, setInternalAuthMode] = useState<AuthMode | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    setViewerState(initialViewer);
    if (initialViewer && (initialViewer.username || initialViewer.name)) {
      saveRememberedProfile({
        name: initialViewer.name,
        username: initialViewer.username,
        headline: initialViewer.headline,
      });
    }
  }, [initialViewer]);

  const activeAuthMode = authModalMode ?? internalAuthMode;
  const needsOnboarding = Boolean(viewer && !viewer.username);

  function setViewer(next: Viewer | null) {
    setViewerState(next);
    if (next && (next.username || next.name)) {
      saveRememberedProfile({
        name: next.name,
        username: next.username,
        headline: next.headline,
      });
    }
    onViewerChange?.(next);
  }

  async function refreshViewer() {
    try {
      const res = await api<{ viewer: Viewer | null }>({ query: { view: "session" } });
      setViewer(res.viewer);
    } catch {
      // Ignore silent refresh error
    }
  }

  function openAuth(mode: AuthMode = "signin") {
    if (onRequestAuth) onRequestAuth(mode);
    else setInternalAuthMode(mode);
  }

  function closeAuth() {
    if (onCloseAuthModal) onCloseAuthModal();
    setInternalAuthMode(null);
  }

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await api({ payload: { action: "signOut" } });
      setViewer(null);
    } catch (err) {
      setSignOutError(errorText(err));
    } finally {
      setSigningOut(false);
    }
  }

  const username = viewer?.username;

  const minimizedFooter = (
    <footer
      aria-label="Community footer"
      className={`border-t pt-3 text-[11px] leading-relaxed ${styles.line} ${styles.muted}`}
    >
      <nav aria-label="Footer links" className="flex flex-wrap gap-x-3 gap-y-1">
        <Link href="/#about" className="hover:underline">About</Link>
        <Link href="/terms" className="hover:underline">Terms</Link>
        <Link href="/privacy" className="hover:underline">Privacy</Link>
        <Link href="/privacy#cookies" className="hover:underline">Cookies</Link>
        <Link href="/privacy#accessibility" className="hover:underline">Accessibility</Link>
      </nav>
      <p className="mt-2 font-medium">© 2026 1008 Network</p>
    </footer>
  );

  return (
    <div data-community-board className={styles.shell} data-theme={resolvedTheme}>
      <div className={styles.grid}>
        <aside className={styles.side} aria-label="Community navigation bar">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 min-[821px]:block">
              <Link href="/community" aria-label="1008 Network Community" className="inline-flex items-baseline rounded-lg">
                <Logo size="lg" asLink={false} className="whitespace-nowrap [&>span]:text-[23px]" />
              </Link>
            </div>

            <div className="mt-3 min-[821px]:mt-4">
              <Suspense fallback={null}>
                <SidebarSearch />
              </Suspense>
            </div>

            <nav aria-label="Community navigation" className="mt-3 flex flex-wrap gap-1 min-[821px]:mt-4 min-[821px]:grid">
              <Link href="/community" className={styles.sideAction} aria-current={pathname === "/community" ? "page" : undefined}>
                <House size={18} aria-hidden="true" /> Feed
              </Link>
              {viewer && username ? (
                <>
                  <Link href="/community?view=saved" className={styles.sideAction}>
                    <Bookmark size={18} aria-hidden="true" /> Saved
                  </Link>
                  <Link href="/community?view=mine" className={styles.sideAction}>
                    <FileText size={18} aria-hidden="true" /> My posts
                  </Link>
                  <Link href="/community/notifications" className={styles.sideAction} aria-current={pathname === "/community/notifications" ? "page" : undefined}>
                    <Bell size={18} aria-hidden="true" /> Notifications
                    {viewer.unreadNotifications > 0 && <span className={styles.navBadge}>{viewer.unreadNotifications > 99 ? "99+" : viewer.unreadNotifications}</span>}
                  </Link>
                  <Link href="/community/settings" className={styles.sideAction} aria-current={pathname === "/community/settings" ? "page" : undefined}>
                    <Settings size={18} aria-hidden="true" /> Settings
                  </Link>
                  {viewer.moderator && !viewer.suspendedUntil && (
                    <Link href="/community/mod" className={styles.sideAction} aria-current={pathname === "/community/mod" ? "page" : undefined}>
                      <Shield size={18} aria-hidden="true" /> Moderation
                    </Link>
                  )}
                </>
              ) : (
                <button type="button" className={styles.sideAction} onClick={() => openAuth("signup")}>
                  <Bookmark size={18} aria-hidden="true" /> Join to save & post
                </button>
              )}
            </nav>
          </div>

          <div className={`flex flex-wrap items-center gap-3 border-t pt-3 min-[821px]:grid min-[821px]:gap-2.5 min-[821px]:pt-4 ${styles.line}`}>
            {viewer && username ? (
              <>
                <Link href={`/community/u/${username}`} className="flex min-w-0 items-center gap-2.5 rounded-lg py-1.5 hover:opacity-85">
                  <CommunityAvatar username={username} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{viewer.name || username}</p>
                    <p className={`truncate text-xs ${styles.muted}`}>@{username}</p>
                  </div>
                </Link>
                <div className="py-0.5">
                  <ThemeToggle size="sm" />
                </div>
                <button type="button" className={styles.sideAction} disabled={signingOut} onClick={() => void handleSignOut()}>
                  {signingOut ? <InfinityLoader size="xs" showLabel label="Signing out…" /> : <><LogOut size={17} aria-hidden="true" /> Sign out</>}
                </button>
                {signOutError && <p role="alert" className={`text-sm ${styles.error}`}>{signOutError}</p>}
              </>
            ) : (
              <>
                <div className="py-0.5">
                  <ThemeToggle size="sm" />
                </div>
                <button type="button" className={`${styles.button} w-full`} onClick={() => openAuth("signup")}>
                  Join community
                </button>
                <button type="button" className={`${styles.buttonSecondary} w-full`} onClick={() => openAuth("signin")}>
                  <LogIn size={16} aria-hidden="true" /> Sign in
                </button>
              </>
            )}
            <div className="hidden w-full min-[821px]:block pt-1">
              {minimizedFooter}
            </div>
          </div>
        </aside>

        <div className={styles.main}>
          {children({ viewer, openAuth, setViewer, refreshViewer })}
          <div className="px-4 pt-6 min-[821px]:hidden">
            {minimizedFooter}
          </div>
        </div>
      </div>

      {(activeAuthMode || needsOnboarding) && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={needsOnboarding ? "Complete member profile" : "Sign in to 1008 Network Community"}
          onClick={event => {
            if (event.target === event.currentTarget && !needsOnboarding) closeAuth();
          }}
        >
          <div className={styles.modalCard}>
            {!needsOnboarding && (
              <button
                type="button"
                aria-label="Close sign in dialog"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                onClick={closeAuth}
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
            {needsOnboarding && viewer ? (
              <AccountForm
                viewer={viewer}
                onChange={next => {
                  setViewer(next);
                  if (!next || next.username) closeAuth();
                }}
              />
            ) : (
              <CommunityAccess
                embedded
                initialMode={activeAuthMode ?? "signin"}
                onSignIn={next => {
                  setViewer(next);
                  if (next?.username) closeAuth();
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
