export const pillars = [
  { id: "network", name: "Co-Founders & Talent", description: "Find a co-founder, join a team, or share the role you need to fill." },
  { id: "capital", name: "Funding & Investors", description: "Discuss fundraising, share a business opportunity, or introduce your investment interests." },
  { id: "studio", name: "Outsource Operations", description: "Discuss suppliers, systems, hiring, and the work behind running a business." },
  { id: "gigs", name: "Gigs & Sprints", description: "Brief a short project or discuss the specialist skills it needs." },
] as const;

export type Pillar = typeof pillars[number]["id"];
export const isPillar = (value: unknown): value is Pillar => pillars.some((pillar) => pillar.id === value);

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

export type Post = {
  id: string;
  title: string;
  body: string;
  username: string;
  createdAt: string;
  official: boolean;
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
