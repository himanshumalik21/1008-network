export const pillars = [
  { id: "network", name: "Co-Founders & Talent", description: "Find a co-founder, join a team, or share the role you need to fill." },
  { id: "capital", name: "Funding & Investors", description: "Discuss fundraising, share a business opportunity, or introduce your investment interests." },
  { id: "studio", name: "Outsource Operations", description: "Discuss suppliers, systems, hiring, and the work behind running a business." },
  { id: "gigs", name: "Gigs & Sprints", description: "Brief a short project or discuss the specialist skills it needs." },
] as const;

export type Pillar = typeof pillars[number]["id"];
export const isPillar = (value: unknown): value is Pillar => pillars.some((pillar) => pillar.id === value);

export const postLimits = { titleMin: 8, titleMax: 120, bodyMin: 20, bodyMax: 3_000, tagCount: 5, tagMax: 24 } as const;

const hashtag = new RegExp(`^[a-z0-9_]{1,${postLimits.tagMax}}$`, "i");

export function parseHashtags(value: string) {
  const tags = [...new Set(value.trim().split(/[\s,]+/u).filter(Boolean).map(tag => tag.replace(/^#/, "").toLowerCase()))];
  return tags.length <= postLimits.tagCount && tags.every(tag => hashtag.test(tag)) ? tags : null;
}

export function splitPostText(text: string) {
  const lastBreak = text.lastIndexOf("\n\n");
  const suffix = text.slice(lastBreak + 2).trim();
  const tags = lastBreak > 0 && /^#[a-z0-9_]+(?: #[a-z0-9_]+)*$/i.test(suffix) ? parseHashtags(suffix) : null;
  return tags?.length ? { body: text.slice(0, lastBreak), hashtags: tags } : { body: text, hashtags: [] };
}

export const reactions = [
  { id: "helpful", label: "Helpful" },
  { id: "interested", label: "Interested" },
  { id: "support", label: "Support" },
] as const;

export type Reaction = typeof reactions[number]["id"];
export const isReaction = (value: unknown): value is Reaction => reactions.some((reaction) => reaction.id === value);
export const reportReasons = ["Spam", "Off-topic", "Harassment", "Scam or unsafe content"] as const;

export type Viewer = {
  name: string | null;
  username: string | null;
  suspendedUntil: string | null;
  moderator: boolean;
};

export type PostSource = { name: string; date: string; url: string };

export type Post = {
  id: string;
  title: string;
  body: string;
  pillar: Pillar;
  hashtags: string[];
  username: string;
  createdAt: string;
  official: boolean;
  source?: PostSource;
  commentCount: number;
  counts: Record<Reaction, number>;
  myReaction: Reaction | null;
};

export type Comment = {
  id: string;
  body: string;
  username: string;
  createdAt: string;
};

export type Report = {
  id: string;
  reason: string;
  title: string;
  body: string;
  username: string;
  target: "post" | "comment";
};

export type Page<T> = { items: T[]; next: string | null };
