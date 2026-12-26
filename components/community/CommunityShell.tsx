"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  FileText,
  House,
  Laptop,
  LogIn,
  LogOut,
  Megaphone,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { InfinityLoader } from "@/components/brand/InfinityLoader";
import { Logo } from "@/components/brand/Logo";
import type { Viewer } from "@/lib/community/shared";
import { saveRememberedProfile } from "@/lib/community/rememberedProfile";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useTheme, type ThemePreference } from "@/components/theme/ThemeProvider";
import { AccountForm } from "./AccountForm";
import { CommunityAccess } from "./CommunityAccess";
import { CommunityAvatar } from "./CommunityAvatar";
import { api, errorText } from "./client";
import styles from "./CommunityFeed.module.css";

type AuthMode = "signin" | "signup" | "reset";

function SidebarSearch({
  autoFocus = false,
  onSubmitted,
}: {
  autoFocus?: boolean;
  onSubmitted?: () => void;
}) {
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
    onSubmitted?.();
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
      <Search size={15} aria-hidden="true" className={styles.sideSearchIcon} />
      <input
        type="text"
        inputMode="search"
        autoFocus={autoFocus}
        aria-label="Search community"
        placeholder="Search"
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

function AdvertiseCard({ compact = false }: { compact?: boolean }) {
  return (
    <section aria-label="Advertise on 1008 Network" className={styles.adCard}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-tight">
          <Megaphone size={14} aria-hidden="true" className={styles.accent} />
          Advertise on 1008 Network
        </span>
        <span className={styles.adBadge}>Sample</span>
      </div>

      <div className={styles.adSample}>
        <div className="flex items-start gap-2.5">
          <span className={styles.adSampleAvatar} aria-hidden="true">YB</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold">Your Brand Here</span>
              <span className={styles.adSponsoredTag}>Sponsored</span>
            </div>
            <p className={`mt-1 text-xs leading-relaxed ${styles.muted}`}>
              {compact
                ? "Reach Indian founders, CTOs, investors, and operators in the feed."
                : "Showcase your product, hiring sprint, or B2B service directly to verified founders, CTOs, investors, and operators across India."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-1.5">
        <p className={`text-[11px] leading-snug ${styles.muted}`}>
          Want to feature your brand here? Email us for placement slots and pricing details.
        </p>
        <a
          href="mailto:join@1008.network?subject=Advertise%20on%201008%20Network%20-%20Pricing%20Info"
          className={styles.adCta}
        >
          Email join@1008.network for pricing
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function CompactThemeButton() {
  const { theme, mounted, setTheme } = useTheme();
  const active: ThemePreference = mounted ? theme : "system";
  const next: ThemePreference = active === "system" ? "light" : active === "light" ? "dark" : "system";
  const Icon = active === "light" ? Sun : active === "dark" ? Moon : Laptop;
  const label = `Theme: ${active}. Switch to ${next}`;

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={styles.sideAction}
      onClick={() => setTheme(next)}
    >
      <Icon size={18} aria-hidden="true" />
      <span className={styles.sideLabel}>Theme</span>
    </button>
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
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileDrawerFocusSearch, setMobileDrawerFocusSearch] = useState(false);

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
      className={`pt-2 text-[11.5px] leading-relaxed ${styles.muted}`}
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
          <div className={styles.sideTop}>
            <div className={styles.brandSlot}>
              <Link href="/community" aria-label="1008 Network Community" className={styles.brandFull}>
                <Logo size="lg" asLink={false} className="whitespace-nowrap [&>span]:text-[22px]" />
              </Link>
              <Link href="/community" aria-label="1008 Network Community" className={styles.brandCompact}>
                <Logo size="lg" asLink={false} iconOnly />
              </Link>
            </div>

            <div className={styles.mergedSearch}>
              <Suspense fallback={null}>
                <SidebarSearch />
              </Suspense>
            </div>

            <nav aria-label="Community navigation" className={styles.navList}>
              <button
                type="button"
                title="Search community"
                aria-label="Search community"
                className={`${styles.sideAction} ${styles.compactOnlyTrigger}`}
                onClick={() => {
                  setMobileDrawerFocusSearch(true);
                  setMobileDrawerOpen(true);
                }}
              >
                <Search size={20} aria-hidden="true" />
                <span className={styles.sideLabel}>Search</span>
              </button>

              <Link
                href="/community"
                title="Feed"
                className={styles.sideAction}
                aria-current={pathname === "/community" ? "page" : undefined}
              >
                <House size={20} aria-hidden="true" />
                <span className={styles.sideLabel}>Feed</span>
              </Link>

              {viewer && username ? (
                <>
                  <Link href="/community?view=saved" title="Saved" className={styles.sideAction}>
                    <Bookmark size={20} aria-hidden="true" />
                    <span className={styles.sideLabel}>Saved</span>
                  </Link>
                  <Link href="/community?view=mine" title="My posts" className={styles.sideAction}>
                    <FileText size={20} aria-hidden="true" />
                    <span className={styles.sideLabel}>My posts</span>
                  </Link>
                  <Link
                    href="/community/notifications"
                    title="Notifications"
                    className={styles.sideAction}
                    aria-current={pathname === "/community/notifications" ? "page" : undefined}
                  >
                    <Bell size={20} aria-hidden="true" />
                    <span className={styles.sideLabel}>Notifications</span>
                    {viewer.unreadNotifications > 0 && (
                      <span className={styles.navBadge}>
                        {viewer.unreadNotifications > 99 ? "99+" : viewer.unreadNotifications}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/community/settings"
                    title="Settings"
                    className={styles.sideAction}
                    aria-current={pathname === "/community/settings" ? "page" : undefined}
                  >
                    <Settings size={20} aria-hidden="true" />
                    <span className={styles.sideLabel}>Settings</span>
                  </Link>
                  {viewer.moderator && !viewer.suspendedUntil && (
                    <Link
                      href="/community/mod"
                      title="Moderation"
                      className={styles.sideAction}
                      aria-current={pathname === "/community/mod" ? "page" : undefined}
                    >
                      <Shield size={20} aria-hidden="true" />
                      <span className={styles.sideLabel}>Moderation</span>
                    </Link>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  title="Join to save & post"
                  className={styles.sideAction}
                  onClick={() => openAuth("signup")}
                >
                  <Bookmark size={20} aria-hidden="true" />
                  <span className={styles.sideLabel}>Join to save & post</span>
                </button>
              )}

              <button
                type="button"
                title="Advertise & info"
                aria-label="Open search, advertise, and info drawer"
                className={`${styles.sideAction} ${styles.compactOnlyTrigger}`}
                onClick={() => {
                  setMobileDrawerFocusSearch(false);
                  setMobileDrawerOpen(true);
                }}
              >
                <Megaphone size={20} aria-hidden="true" />
                <span className={styles.sideLabel}>Advertise</span>
              </button>
            </nav>
          </div>

          <div className={`${styles.sideBottom} ${styles.line}`}>
            {viewer && username ? (
              <>
                <Link
                  href={`/community/u/${username}`}
                  title={viewer.name || `@${username}`}
                  className={styles.profileLink}
                >
                  <CommunityAvatar username={username} />
                  <div className={styles.sideProfileText}>
                    <p className="truncate text-sm font-bold">{viewer.name || username}</p>
                    <p className={`truncate text-xs ${styles.muted}`}>@{username}</p>
                  </div>
                </Link>
                <div className={styles.themeWide}>
                  <ThemeToggle size="sm" />
                </div>
                <div className={styles.themeCompact}>
                  <CompactThemeButton />
                </div>
                <button
                  type="button"
                  title="Sign out"
                  aria-label="Sign out"
                  className={styles.sideAction}
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                >
                  {signingOut ? (
                    <InfinityLoader size="xs" showLabel label="Signing out…" />
                  ) : (
                    <>
                      <LogOut size={18} aria-hidden="true" />
                      <span className={styles.sideLabel}>Sign out</span>
                    </>
                  )}
                </button>
                {signOutError && <p role="alert" className={`text-sm ${styles.error}`}>{signOutError}</p>}
              </>
            ) : (
              <>
                <div className={styles.themeWide}>
                  <ThemeToggle size="sm" />
                </div>
                <div className={styles.themeCompact}>
                  <CompactThemeButton />
                </div>
                <button
                  type="button"
                  title="Join community"
                  aria-label="Join community"
                  className={`${styles.button} ${styles.authWide} w-full`}
                  onClick={() => openAuth("signup")}
                >
                  Join community
                </button>
                <button
                  type="button"
                  title="Sign in"
                  aria-label="Sign in"
                  className={`${styles.buttonSecondary} ${styles.authWide} w-full`}
                  onClick={() => openAuth("signin")}
                >
                  <LogIn size={16} aria-hidden="true" /> Sign in
                </button>
                <button
                  type="button"
                  title="Join community"
                  aria-label="Join community"
                  className={`${styles.compactCtaPrimary} ${styles.authCompact}`}
                  onClick={() => openAuth("signup")}
                >
                  <UserPlus size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Sign in"
                  aria-label="Sign in"
                  className={`${styles.compactCtaSecondary} ${styles.authCompact}`}
                  onClick={() => openAuth("signin")}
                >
                  <LogIn size={18} aria-hidden="true" />
                </button>
              </>
            )}

            <div className={styles.mergedInfo}>
              <AdvertiseCard compact />
              <div className="mt-3">
                {minimizedFooter}
              </div>
            </div>
          </div>
        </aside>

        <div className={styles.main}>
          {children({ viewer, openAuth, setViewer, refreshViewer })}
          <div className={styles.compactBottomFooter}>
            <AdvertiseCard compact />
            <div className="mt-3">
              {minimizedFooter}
            </div>
          </div>
        </div>

        <aside className={styles.rightSide} aria-label="Search, sponsorships, and information">
          <div className={styles.rightStack}>
            <Suspense fallback={null}>
              <SidebarSearch />
            </Suspense>
            <AdvertiseCard />
            {minimizedFooter}
          </div>
        </aside>
      </div>

      {mobileDrawerOpen && (
        <div
          className={styles.drawerBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Search, advertise, and community information"
          onClick={event => {
            if (event.target === event.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className={styles.drawerCard}>
            <div className="flex items-center justify-between gap-2 pb-3 border-b mb-3 border-[var(--line)]">
              <Logo size="md" asLink={false} className="whitespace-nowrap [&>span]:text-[20px]" />
              <button
                type="button"
                aria-label="Close panel"
                className="grid h-9 w-9 place-items-center rounded-lg hover:bg-[var(--surface)]"
                onClick={() => setMobileDrawerOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <Suspense fallback={null}>
              <SidebarSearch
                autoFocus={mobileDrawerFocusSearch}
                onSubmitted={() => setMobileDrawerOpen(false)}
              />
            </Suspense>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${styles.muted}`}>Appearance</span>
              <ThemeToggle size="sm" />
            </div>
            <div className="mt-4">
              <AdvertiseCard compact />
            </div>
            <div className="mt-4 border-t pt-3 border-[var(--line)]">
              {minimizedFooter}
            </div>
          </div>
        </div>
      )}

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
