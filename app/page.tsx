import type { Metadata } from "next";
import { DesignTemplateHome } from "@/components/home/DesignTemplateHome";
import { readFeed } from "@/lib/community/feed";
import { getServerToken } from "@/lib/community/server";

export const dynamic = "force-dynamic";

const title = "1008 Network — Founder, Operator & Investor Community in India";
const description =
  "Join the 1008 Network community to find co-founders, connect with capital partners, outsource operations, and share gigs and business playbooks in India.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "1008 Network",
    "Founder Community India",
    "Co-Founders & Talent India",
    "Angel Investors India",
    "Outsource Operations",
    "Gigs and Sprints",
    "Startup Playbooks",
    "Venture Studio India",
  ],
  alternates: { canonical: "https://www.1008.network" },
  openGraph: {
    title,
    description,
    url: "https://www.1008.network",
    siteName: "1008 Network",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://www.1008.network/1008-network-logo.png",
        width: 1200,
        height: 630,
        alt: "1008 Network",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["https://www.1008.network/1008-network-logo.png"],
  },
};

export default async function HomePage() {
  const token = await getServerToken();
  const feed = await readFeed({ sort: "active", limit: 4, token }).catch(() => ({ items: [] }));
  return <DesignTemplateHome initialPosts={feed.items} />;
}
