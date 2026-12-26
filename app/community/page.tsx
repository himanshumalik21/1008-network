import type { Metadata } from "next";
import { CommunityBoard } from "@/components/community/CommunityBoard";
import { isPillar } from "@/lib/community/shared";

export const metadata: Metadata = {
  title: "Community",
  description: "Sign in to join verified members in the 1008 Network community.",
  robots: { index: false, follow: true },
};

export default async function CommunityPage({ searchParams }: {
  searchParams: Promise<{ pillar?: string | string[]; compose?: string; account?: string; reset?: string }>;
}) {
  const query = await searchParams;
  const pillar = isPillar(query.pillar) ? query.pillar : "network";
  const compose = query.compose === "1";
  const account = query.account === "1";
  const reset = query.reset === "1";

  return <CommunityBoard
    key={`${pillar}:${compose}:${account}:${reset}`}
    initialPillar={pillar}
    initialCompose={compose}
    initialAccount={account}
    initialReset={reset}
  />;
}
