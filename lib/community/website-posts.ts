import type { Prisma } from "@prisma/client";
import { activeMember, isModerator } from "./auth";
import { transaction } from "./db";
import { CommunityError, contentFingerprint, digest, hasSecretKey, seal } from "./security";
import type { Pillar } from "./shared";

export const websiteAuthorId = "bc600074-5fd6-4a28-85cc-6d56ce818c76";

// Stable IDs make importing the starter cards safe to repeat without reopening hidden discussions.
export const websitePosts: Array<{ id: string; pillar: Pillar; title: string; body: string }> = [
  {
    id: "78f28d56-e0bb-4bd9-98c5-a663aac53c61",
    pillar: "network",
    title: "What are you building, and who would you build it with?",
    body: "Building a startup and looking for a co-founder or an early teammate? Share the customer problem, your stage, what you already bring to the team, and what you’d want someone else to own. Include your location or remote preference and whether the role is full-time, part-time, or equity-based.\n\nLooking to join a startup? Introduce yourself with one thing you’ve built and the kind of team you’d like to join.",
  },
  {
    id: "357fbd8c-cdc0-41b6-904e-f374223bc895",
    pillar: "capital",
    title: "What milestone would your first round of funding unlock?",
    body: "If you’re considering an angel or pre-seed round, share what you’re building, what you’ve validated with customers, and the next milestone the money would help you reach. It could be shipping a prototype, converting pilots to paying customers, or funding a first production run.\n\nIf you invest in early-stage startups, share the sectors and stages you look at and one signal that earns a first conversation. Keep sensitive numbers and customer names private.",
  },
  {
    id: "ab8d63ef-4452-452a-8d84-8ba504b98f4d",
    pillar: "studio",
    title: "Which recurring task would you hand off first?",
    body: "As your startup gets its first customers, what keeps pulling you away from building or selling? It could be supplier sourcing, fulfilment, bookkeeping, onboarding, or hiring coordination. Share what happens today, how often it happens, and what a reliable handoff would look like.\n\nIf you’ve outsourced that work or run it for a startup, share what you kept in-house and how you checked the quality of the handoff.",
  },
  {
    id: "644eb71b-434b-4a2e-8bc5-96ecf7d8918f",
    pillar: "gigs",
    title: "What could a specialist help your startup ship in two weeks?",
    body: "Need help with a short project? Post a brief for a deliverable you can review at the end, such as a clickable prototype, a shortlist of qualified suppliers, or a dashboard for your first customers. Include the deadline, budget range, and what a finished handoff should include.\n\nIf you’re available for a sprint, reply with the work you take on, a relevant example, and when you could start.",
  },
];

async function importPosts(tx: Prisma.TransactionClient, posts: typeof websitePosts) {
  const username = "1008-network";
  const usernameKey = digest("username", username);
  const sealEnabled = hasSecretKey();

  await tx.communityAccount.upsert({
    where: { id: websiteAuthorId },
    update: {
      usernameKey,
      username,
      displayName: "1008 Network",
      headline: "Official discussions for startup founders and builders",
      ...(sealEnabled && { usernameCipher: seal(username, `account:${websiteAuthorId}:username`) }),
    },
    create: {
      id: websiteAuthorId,
      emailKey: digest("community-system", websiteAuthorId),
      emailCipher: seal("", `account:${websiteAuthorId}:email`),
      nameCipher: seal("1008 Network", `account:${websiteAuthorId}:name`),
      usernameKey,
      username,
      displayName: "1008 Network",
      headline: "Official discussions for startup founders and builders",
      role: "ADMIN",
      ...(sealEnabled && { usernameCipher: seal(username, `account:${websiteAuthorId}:username`) }),
    },
  });

  const result = await tx.communityPost.createMany({
    skipDuplicates: true,
    data: posts.map(({ id, pillar, title, body }) => ({
      id,
      pillar,
      authorId: websiteAuthorId,
      visibility: "MEMBERS_ONLY",
      intent: "DISCUSSION",
      title,
      body,
      ...(sealEnabled && {
        titleCipher: seal(title, `post:${id}:title`),
        bodyCipher: seal(body, `post:${id}:body`),
      }),
      fingerprint: contentFingerprint(body),
    })),
  });
  return { added: result.count };
}

export async function addWebsitePosts(token?: string) {
  return transaction(async tx => {
    const moderator = await activeMember(tx, token);
    if (!isModerator(moderator)) throw new CommunityError(403, "Moderator access is required.");
    return importPosts(tx, websitePosts);
  });
}
