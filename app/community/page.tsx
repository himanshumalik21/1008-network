import type { Metadata } from "next";
import { CommunityBoard } from "@/components/community/CommunityBoard";
import { viewerForAccount } from "@/lib/community/auth";
import { readFeed } from "@/lib/community/feed";
import { getServerAccount, getServerToken } from "@/lib/community/server";
import { isIntent, isPillar } from "@/lib/community/shared";

export const dynamic = "force-dynamic";
export const preferredRegion = ["iad1"];

export const metadata: Metadata = {
  title: "Community Forum for Founders, Investors & Operators",
  description:
    "Browse discussions on co-founders, startup fundraising, outsourced operations, and short-term sprints in the 1008 Network community.",
  alternates: { canonical: "https://www.1008.network/community" },
  openGraph: {
    title: "1008 Network Community — Founder, Investor & Operator Discussions",
    description:
      "Connect with builders across India to find co-founders, discuss fundraising, outsource operations, and share gigs.",
    url: "https://www.1008.network/community",
  },
  robots: { index: true, follow: true },
};

export default async function CommunityPage({ searchParams }: {
  searchParams: Promise<{
    pillar?: string | string[];
    tag?: string;
    intent?: string;
    sort?: string;
    view?: string;
    q?: string;
    compose?: string;
    reset?: string;
    auth?: string;
  }>;
}) {
  const query = await searchParams;
  const pillar = isPillar(query.pillar) ? query.pillar : "all";
  const tag = typeof query.tag === "string" ? query.tag.replace(/^#/, "").toLowerCase() : "";
  const intent = isIntent(query.intent) ? query.intent : "";
  const sort = query.sort === "active" || query.sort === "top" ? query.sort : "latest";
  const view = query.view === "saved" || query.view === "mine" ? query.view : "home";
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const compose = query.compose === "1";
  const reset = query.reset === "1";
  const auth = query.auth === "signup" || query.auth === "signin" ? query.auth : null;

  const token = await getServerToken();
  const account = await getServerAccount().catch(() => null);
  const effectiveView = (view === "saved" || view === "mine") && !(account?.username || account?.usernameCipher) ? "home" : view;

  const [viewer, initialFeed] = await Promise.all([
    viewerForAccount(account).catch(() => null),
    readFeed({
      pillar,
      sort,
      token,
      preloadedAccount: account,
      search: search.length >= 2 ? search : null,
      tag: tag || null,
      intent: intent || null,
      view: effectiveView,
    }).catch(() => ({ items: [], next: null })),
  ]);

  return (
    <CommunityBoard
      key={`${pillar}:${tag}:${intent}:${sort}:${view}:${search}:${compose}:${reset}:${auth ?? ""}`}
      initialViewer={viewer}
      initialFeed={initialFeed}
      initialPillar={pillar}
      initialTag={tag}
      initialIntent={intent}
      initialSort={sort}
      initialView={view}
      initialSearch={search}
      initialCompose={compose}
      initialReset={reset}
      initialAuth={auth}
    />
  );
}
