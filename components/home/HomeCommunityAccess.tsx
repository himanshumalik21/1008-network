"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Settings, Trash2, UserPlus } from "lucide-react";
import { CommunityAccess } from "@/components/community/CommunityAccess";
import { CommunityAvatar } from "@/components/community/CommunityAvatar";
import { api, primary, secondary } from "@/components/community/client";
import {
  clearRememberedProfile,
  readRememberedProfile,
  saveRememberedProfile,
  type RememberedProfile,
} from "@/lib/community/rememberedProfile";
import type { Viewer } from "@/lib/community/shared";

type CardView = "profile" | "signin" | "signup";

export function HomeCommunityAccess() {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [remembered, setRemembered] = useState<RememberedProfile | null>(null);
  const [view, setView] = useState<CardView>("signin");
  const [removing, setRemoving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = readRememberedProfile();
    if (stored) {
      setRemembered(stored);
      setView("profile");
    }

    const controller = new AbortController();
    void api<{ viewer: Viewer | null }>({
      query: { view: "session" },
      signal: controller.signal,
    })
      .then(({ viewer: active }) => {
        if (controller.signal.aborted) return;
        setViewer(active);
        if (active) {
          saveRememberedProfile({
            name: active.name,
            username: active.username,
            headline: active.headline,
          });
          setRemembered(readRememberedProfile() ?? {
            name: active.name,
            username: active.username ?? "",
            headline: active.headline,
          });
          setView("profile");
        }
      })
      .catch(() => {
        // Keep stored profile or sign-in form if session check fails.
      });

    return () => controller.abort();
  }, []);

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

  async function handleRemoveProfiles() {
    setMenuOpen(false);
    setRemoving(true);
    clearRememberedProfile();
    setRemembered(null);
    if (viewer) {
      try {
        await api({ payload: { action: "signOut" } });
      } catch {
        // Local profile is cleared regardless.
      }
      setViewer(null);
    }
    setView("signin");
    setRemoving(false);
  }

  const profileName = viewer?.name || remembered?.name || (viewer?.username ? `@${viewer.username}` : remembered?.username ? `@${remembered.username}` : "1008 Member");
  const profileUsername = viewer?.username || remembered?.username || profileName;
  const profileHandle = viewer?.username || remembered?.username || "";
  const hasSavedProfile = Boolean(viewer || remembered);

  return (
    <section aria-label="Community account access" className="relative w-full min-w-0 lg:ml-auto lg:max-w-[460px]">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-3 -z-10 rounded-[36px] bg-gradient-to-tr from-indigo-400/20 via-teal-300/10 to-teal-300/20 blur-2xl" />
      <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-xl shadow-indigo-950/5 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/40 sm:p-8 transition-colors">
        {view === "profile" && hasSavedProfile ? (
          <div className="relative flex flex-col pt-2">
            {/* Settings gear button & dropdown on top-right of Avatar */}
            <div ref={menuRef} className="absolute right-0 top-0 z-20">
              <button
                type="button"
                aria-label="Profile browser settings"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                disabled={removing}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4338CA] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white disabled:opacity-50"
              >
                <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Profile actions"
                  className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-950/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={removing}
                    onClick={() => void handleRemoveProfiles()}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4338CA] dark:text-slate-200 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{removing ? "Removing…" : "Remove profile from this browser"}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              <CommunityAvatar username={profileUsername} size="xl" />
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#0A2540] dark:text-white">
                {profileName}
              </h2>
              {profileHandle && profileName !== `@${profileHandle}` && (
                <p className="mt-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                  @{profileHandle}
                </p>
              )}
              {(viewer?.headline || remembered?.headline) && (
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {viewer?.headline || remembered?.headline}
                </p>
              )}
            </div>

            <div className="mt-6 grid gap-2.5">
              {viewer ? (
                <Link
                  href="/community"
                  prefetch={false}
                  className={`${primary} w-full min-h-12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700`}
                >
                  Continue <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setView("signin")}
                  className={`${primary} w-full min-h-12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700`}
                >
                  Continue <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setView("signup")}
                className={`${secondary} w-full min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4338CA]`}
              >
                <UserPlus aria-hidden="true" className="h-4 w-4" />
                Create new account
              </button>
            </div>
          </div>
        ) : (
          <div>
            {hasSavedProfile && (
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => setView("profile")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                >
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                  Back to {profileName}
                </button>
              </div>
            )}
            <CommunityAccess
              key={`${view}-${remembered?.email ?? ""}`}
              embedded
              initialMode={view === "signup" ? "signup" : "signin"}
              initialEmail={view === "signin" ? (remembered?.email ?? "") : ""}
              onSignIn={() => window.location.assign("/community")}
            />
          </div>
        )}
      </div>
    </section>
  );
}
