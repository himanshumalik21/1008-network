"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CommunityAccess } from "@/components/community/CommunityAccess";
import { api, primary } from "@/components/community/client";
import type { Viewer } from "@/lib/community/shared";

export function HomeCommunityAccess() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void api<{ viewer: Viewer | null }>({
      query: { view: "session" },
      signal: controller.signal,
    }).then(({ viewer }) => {
      if (!controller.signal.aborted) setSignedIn(Boolean(viewer));
    }).catch(() => {
      // The sign-in form remains available if the session check fails.
    });
    return () => controller.abort();
  }, []);

  return (
    <section aria-label="Community account access" className="relative w-full min-w-0 lg:ml-auto lg:max-w-[460px]">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-3 -z-10 rounded-[36px] bg-gradient-to-tr from-indigo-400/20 via-teal-300/10 to-teal-300/20 blur-2xl" />
      <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-xl shadow-indigo-950/5 dark:border-slate-800 dark:bg-[#111827] dark:shadow-black/40 sm:p-8 transition-colors">
        {signedIn ? (
          <div className="py-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#0A2540] dark:text-white sm:text-3xl">Welcome back</h2>
            <Link href="/community" prefetch={false} className={`${primary} mt-6 w-full min-h-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700`}>
              Continue to Community <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <CommunityAccess embedded onSignIn={() => window.location.assign("/community")} />
        )}
      </div>
    </section>
  );
}
