import type { Prisma } from "@prisma/client";
import { activeMember, isModerator } from "./auth";
import { transaction } from "./db";
import { CommunityError, contentFingerprint, digest, hasSecretKey, seal } from "./security";
import type { Pillar } from "./shared";

export const websiteAuthorId = "bc600074-5fd6-4a28-85cc-6d56ce818c76";

// Stable IDs make importing the starter cards safe to repeat without reopening hidden discussions.
const websitePosts: Array<{ id: string; pillar: Pillar; title: string; body: string }> = [
  {
    id: "ad0b2b09-0a47-4a43-be71-a77d195b8464", pillar: "network",
    title: "Indiafy is looking for technology and supply-chain co-founders",
    body: "Indiafy’s website listing describes a marketplace that connects wholesale procurement, retail, and fulfilment. The Noida-based project lists two complementary needs: a partner to build the multi-vendor platform and a partner to lead regional logistics.\n\nIf you have operated a marketplace or built a distribution network, introduce yourself and describe the part you could own.",
  },
  {
    id: "2364cf60-bdf4-4cde-a084-43a569746fa2", pillar: "network",
    title: "Bharat Bolo is looking for a technical co-founder",
    body: "The Mumbai-based Bharat Bolo team is exploring multilingual AI for Indian businesses. Its talent listing calls for a hands-on technical co-founder to shape a first product across speech recognition, language models, and the application that uses them.\n\nWhich Indian-language systems have you shipped, and what would you test first with customers?",
  },
  {
    id: "20ea70eb-3955-4c5e-9089-afea1ea22a47", pillar: "network",
    title: "Poriseba seeks a commercial partner for home healthcare",
    body: "Poriseba’s Kolkata listing focuses on elderly care and support following hospital discharge. The team is looking for a commercial partner who can build institutional relationships and grow the service.\n\nIf you have led healthcare partnerships or local service expansion, share your experience in the discussion.",
  },
  {
    id: "0c7e60b2-d611-4a25-ad19-f99300cd4d13", pillar: "network",
    title: "Pacific Designs is looking for a commercial co-founder",
    body: "Pacific Designs is rebuilding its commercial and corporate fit-out business. Its listing seeks a partner who can lead business development and help shape how the company finances and manages projects.\n\nOperators with experience winning or running commercial renovation work can introduce themselves here.",
  },
  {
    id: "17b8dc2d-40d2-47a7-99dd-57e13b5c4f43", pillar: "capital",
    title: "Growth capital for EV battery assembly in Chakan",
    body: "The Capital page lists a Chakan EV battery assembly project planning to fund cell sorting, welding equipment, and testing capacity.\n\nWhat should investors ask about equipment utilisation, customer commitments, and the timing of certification before assessing an expansion like this?",
  },
  {
    id: "16061ca5-701a-4aba-be90-e14b51e90666", pillar: "capital",
    title: "Working capital for a Rajkot precision components exporter",
    body: "The published Rajkot example involves a five-axis machining business looking to finance raw materials and bridge the time between export shipment and customer payment.\n\nDiscuss which records would help assess the working-capital need, such as order coverage, receivables ageing, and supplier payment terms.",
  },
  {
    id: "e75320a1-2e9a-43b4-9845-878823cab48a", pillar: "capital",
    title: "Expansion capital for a Nashik food-processing operation",
    body: "The Capital page describes a Nashik cold-chain and dehydration project planning to add drying capacity and refrigerated dispatch.\n\nWhat milestones would help distinguish demand growth from a logistics or processing bottleneck?",
  },
  {
    id: "de238302-661a-43ae-9346-e97dd13444bd", pillar: "capital",
    title: "Seed-stage discussion on school bus fleet telematics",
    body: "The published Gurugram example combines bus tracking hardware with software for parents and dispatch teams. Expansion would involve producing more units and moving installations from pilot use into repeatable deployments.\n\nWhich evidence would you want to see on installation cost, recurring revenue, and school procurement cycles?",
  },
  {
    id: "e00b97f8-2e93-402f-bae0-0d5969507f33", pillar: "studio",
    title: "Set up supplier and inventory operations for a manufacturing business",
    body: "For the Studio’s manufacturing and supply-chain track, discuss building a workflow from supplier qualification and purchase orders through incoming checks, inventory, and invoicing.\n\nShare what you manufacture or distribute, where orders get delayed, and which process you would fix first.",
  },
  {
    id: "e5be91c7-eec7-4d74-a19a-6a0d164540eb", pillar: "studio",
    title: "Turn a B2B software pilot into an operating product",
    body: "The Studio’s software track covers production systems, integrations, and customer onboarding. This discussion is for teams with a pilot that need a reliable way to onboard the next customer and hand support over to an internal team.\n\nWhat is slowing your next rollout?",
  },
  {
    id: "0097869a-9d94-4bd0-b9d0-12a576ba1796", pillar: "studio",
    title: "Plan the first production and fulfilment run for a consumer brand",
    body: "The Studio’s consumer-products track covers contract manufacturing, packaging, warehousing, and launch operations. Discuss how to coordinate a first batch with inventory, distribution, and fulfilment.\n\nShare your category, current stage, and where you need operating support.",
  },
  {
    id: "46682188-cb85-4971-84cd-6bdd3b9b6c6c", pillar: "studio",
    title: "Document operations for a specialised service business",
    body: "The Studio’s specialised-services track covers operating procedures, staff workflows, and billing systems. This discussion is for founders setting up service intake, scheduling, and handovers that a growing team can follow.\n\nDescribe one workflow that still depends on a founder or manager.",
  },
  {
    id: "d3ca5470-e0ec-4eb4-ac90-873069c569b5", pillar: "gigs",
    title: "ShotConnect sprint: onboard photography studios and stylists",
    body: "The published two-to-four-week brief asks for help building a supplier directory, standardising terms, and onboarding studios and stylists across multiple Indian metros.\n\nIf you have led vendor acquisition for a marketplace, share a comparable project and how you would validate the directory.",
  },
  {
    id: "0eb9a44a-794b-461d-ab78-d5b158128154", pillar: "gigs",
    title: "Pacific Designs sprint: build a commercial fit-out BOQ model",
    body: "The published brief calls for an estimating workbook for commercial fit-outs, covering civil work, services, and joinery. The scope includes reusable rate analyses and a quote format that shows project margins.\n\nIf you build estimates or quantity schedules, share the structure you would use to keep rates current.",
  },
  {
    id: "ea940452-65c7-4a75-a19e-24ede94ffe4d", pillar: "gigs",
    title: "Bharat Bolo sprint: prototype a multilingual speech workflow",
    body: "The published sprint brings together Indian-language speech recognition, language processing, and a browser demo. The goal is to show an end-to-end conversation workflow that the team can evaluate.\n\nSpecialists can share which languages they have worked with and how they would measure quality in the demo.",
  },
  {
    id: "ab9f3fcc-ffc4-49fa-b1b9-cb642738e422", pillar: "gigs",
    title: "Poriseba sprint: standardise home-care handoffs",
    body: "The published Kolkata brief covers caregiver procedures, hospital discharge referrals, and coordination after a patient returns home. The deliverable is a workflow the team can use across referral intake, scheduling, and reporting.\n\nIf you have documented a similar service operation, share your approach without including patient information.",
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
      headline: "Official community prompts and market discussions",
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
      headline: "Official community prompts and market discussions",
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
      visibility: "PUBLIC",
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
