import type { Metadata } from "next";
import { DesignTemplateHome } from "@/components/home/DesignTemplateHome";

const title = "1008 Network — Build and Grow Your Business in India";
const description =
  "Find co-founders, connect with capital partners, and get hands-on help building software, supply chains, and operations for your business in India.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "1008 Network",
    "Co-Founders & Talent India",
    "Angel Investors India",
    "Outsource Operations",
    "Project Sprints",
    "Startup Playbooks",
    "Venture Studio India",
    "Founder Community",
  ],
  alternates: {
    canonical: "https://www.1008.network",
  },
  openGraph: {
    title,
    description,
    url: "https://www.1008.network",
    siteName: "1008 Network",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://www.1008.network/brand/1008_logo_stacked_transparent.png",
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
    images: ["https://www.1008.network/brand/1008_logo_stacked_transparent.png"],
  },
};

export default function HomePage() {
  return <DesignTemplateHome />;
}
