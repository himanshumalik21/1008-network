import type { Metadata } from "next";
import { PostDetailView } from "@/components/community/PostDetailView";
import { viewerForAccount } from "@/lib/community/auth";
import { readComments, readSinglePost } from "@/lib/community/feed";
import { CommunityError } from "@/lib/community/security";
import { getServerAccount, getServerToken } from "@/lib/community/server";

export const dynamic = "force-dynamic";
export const preferredRegion = ["iad1"];

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const token = await getServerToken();
  const account = await getServerAccount().catch(() => null);
  try {
    const post = await readSinglePost(id, token, account);
    if (!post || post.visibility === "MEMBERS_ONLY") {
      return {
        title: "Discussion | 1008 Network Community",
        robots: { index: false, follow: true },
      };
    }
    const excerpt = post.body.replace(/\s+/g, " ").slice(0, 155);
    return {
      title: post.title,
      description: excerpt,
      alternates: { canonical: `https://www.1008.network/community/post/${post.id}` },
      openGraph: {
        title: post.title,
        description: excerpt,
        url: `https://www.1008.network/community/post/${post.id}`,
        type: "article",
      },
      robots: { index: true, follow: true },
    };
  } catch {
    return {
      title: "Discussion | 1008 Network Community",
      robots: { index: false, follow: true },
    };
  }
}

export default async function CommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await getServerToken();
  const account = await getServerAccount().catch(() => null);
  const viewer = await viewerForAccount(account).catch(() => null);

  let post = null;
  let restricted = false;
  let comments = null;

  try {
    post = await readSinglePost(id, token, account);
    if (post) {
      comments = await readComments(post.id, null, token, "newest", account);
    }
  } catch (err) {
    if (err instanceof CommunityError && err.status === 401) {
      restricted = true;
    }
  }

  const jsonLd = post && post.visibility === "PUBLIC" ? {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: post.title,
    text: post.body,
    url: `https://www.1008.network/community/post/${post.id}`,
    datePublished: post.createdAt,
    ...(post.editedAt && { dateModified: post.editedAt }),
    author: {
      "@type": "Person",
      name: post.displayName,
      url: `https://www.1008.network/community/u/${post.username}`,
    },
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: "https://schema.org/CommentAction",
      userInteractionCount: post.commentCount,
    },
  } : null;

  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}
      <PostDetailView
        initialViewer={viewer}
        initialPost={post}
        initialComments={comments}
        restricted={restricted}
      />
    </>
  );
}
