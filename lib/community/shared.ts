export const pillars = [
  { id: "network", name: "Co-Founders & Talent", description: "Find a co-founder, join a team, or share the role you need to fill." },
  { id: "capital", name: "Funding & Investors", description: "Discuss fundraising, share a business opportunity, or introduce your investment interests." },
  { id: "studio", name: "Outsource Operations", description: "Discuss suppliers, systems, hiring, and the work behind running a business." },
  { id: "gigs", name: "Gigs & Sprints", description: "Brief a short project or discuss the specialist skills it needs." },
] as const;

export type Pillar = typeof pillars[number]["id"];
export const isPillar = (value: unknown): value is Pillar => pillars.some((pillar) => pillar.id === value);

export const postIntents = [
  { id: "DISCUSSION", label: "Discussion" },
  { id: "SEEKING", label: "Seeking" },
  { id: "OFFERING", label: "Offering" },
] as const;

export type PostIntent = typeof postIntents[number]["id"];
export const isIntent = (value: unknown): value is PostIntent => postIntents.some((item) => item.id === value);

export const visibilities = ["PUBLIC", "MEMBERS_ONLY"] as const;
export type PostVisibility = typeof visibilities[number];
export const isVisibility = (value: unknown): value is PostVisibility => visibilities.some((item) => item === value);

export const roles = ["MEMBER", "MODERATOR", "ADMIN"] as const;
export type MemberRole = typeof roles[number];
export const isMemberRole = (value: unknown): value is MemberRole => roles.some((item) => item === value);

export const postLimits = { titleMin: 8, titleMax: 120, bodyMin: 20, bodyMax: 3_000, tagCount: 5, tagMax: 24 } as const;
export const POST_RETENTION_DAYS = 45;
export const POST_RETENTION_MS = POST_RETENTION_DAYS * 86_400_000;

export function activePostCutoff(now = Date.now()) {
  return new Date(now - POST_RETENTION_MS);
}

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
  id: string;
  name: string | null;
  username: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  industry: string | null;
  roleTitle: string | null;
  company: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  skills: string[];
  seekingHelp: string[];
  offeringHelp: string[];
  profileVisibility: "PUBLIC" | "MEMBERS_ONLY";
  role: MemberRole;
  suspendedUntil: string | null;
  moderator: boolean;
  admin: boolean;
  unreadNotifications: number;
  onboardingCompleted: boolean;
  notifyReplies: boolean;
  notifyMentions: boolean;
  notifyModeration: boolean;
  notifyDigest: boolean;
};

export type PublicProfile = {
  username: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  industry: string | null;
  roleTitle: string | null;
  company: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  skills: string[];
  seekingHelp: string[];
  offeringHelp: string[];
  profileVisibility: "PUBLIC" | "MEMBERS_ONLY";
  role: MemberRole;
  official: boolean;
  joinedAt: string;
  postCount: number;
  commentCount: number;
  completionPercent: number;
  restricted?: boolean;
};

export type MemberCard = {
  username: string;
  displayName: string;
  headline: string | null;
  location: string | null;
  industry: string | null;
  roleTitle: string | null;
  company: string | null;
  skills: string[];
  seekingHelp: string[];
  offeringHelp: string[];
  postCount: number;
};

export function profileCompletionPercent(input: {
  name?: string | null;
  username?: string | null;
  headline?: string | null;
  bio?: string | null;
  location?: string | null;
  industry?: string | null;
  roleTitle?: string | null;
  skills?: string[];
  seekingHelp?: string[];
  offeringHelp?: string[];
}): number {
  const checks = [
    Boolean(input.name?.trim()),
    Boolean(input.username?.trim()),
    Boolean(input.headline?.trim() || input.roleTitle?.trim()),
    Boolean(input.bio?.trim()),
    Boolean(input.location?.trim()),
    Boolean(input.industry?.trim()),
    Boolean(input.skills && input.skills.length > 0),
    Boolean((input.seekingHelp && input.seekingHelp.length > 0) || (input.offeringHelp && input.offeringHelp.length > 0)),
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}

export type PostSource = { name: string; date: string; url: string };

export type Post = {
  id: string;
  title: string;
  body: string;
  pillar: Pillar;
  visibility: PostVisibility;
  intent: PostIntent;
  location: string | null;
  roleLabel: string | null;
  skills: string[];
  hashtags: string[];
  username: string;
  displayName: string;
  authorHeadline: string | null;
  createdAt: string;
  editedAt: string | null;
  pinnedAt: string | null;
  official: boolean;
  canEdit: boolean;
  canDelete: boolean;
  bookmarked: boolean;
  source?: PostSource;
  commentCount: number;
  counts: Record<Reaction, number>;
  myReaction: Reaction | null;
};

export type Comment = {
  id: string;
  postId: string;
  parentId: string | null;
  body: string;
  username: string;
  displayName: string;
  createdAt: string;
  editedAt: string | null;
  helpfulCount: number;
  myHelpful: boolean;
  canEdit: boolean;
  canDelete: boolean;
  replies?: Comment[];
};

export type NotificationItem = {
  id: string;
  type: string;
  postId: string | null;
  commentId: string | null;
  actorUsername: string | null;
  message: string;
  readAt: string | null;
  createdAt: string;
};

export type SessionItem = {
  id: string;
  current: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
};

export type Report = {
  id: string;
  reason: string;
  title: string;
  body: string;
  username: string;
  target: "post" | "comment";
  postId: string;
  createdAt: string;
};

export type ModPost = {
  id: string;
  title: string;
  pillar: string;
  visibility: string;
  username: string;
  createdAt: string;
  hiddenAt: string | null;
  pinnedAt: string | null;
  deletedAt: string | null;
  commentCount: number;
};

export type ModUser = {
  id: string;
  username: string;
  displayName: string;
  role: MemberRole;
  createdAt: string;
  suspendedUntil: string | null;
  bannedAt: string | null;
  deactivatedAt: string | null;
  postCount: number;
};

export type AuditEntry = {
  id: string;
  actorUsername: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details: string | null;
  createdAt: string;
};

export type AdminStats = {
  members: number;
  publicPosts: number;
  membersOnlyPosts: number;
  comments: number;
  openReports: number;
  suspendedUsers: number;
};

export type Page<T> = { items: T[]; next: string | null; trendingTags?: { tag: string; count: number }[] };
