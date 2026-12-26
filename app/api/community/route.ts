import { NextRequest, NextResponse } from "next/server";
import {
  accountFor, changePassword, completePassword, confirmEmailChange, deactivateAccount,
  deleteAccount, exportMyData, listSessions, memberFor, readMembersDirectory, readPublicProfile,
  requestEmailChange, requestPasswordCode, revokeOtherSessions, sessionAge, setupProfile,
  signInWithPassword, signOut, updatePreferences, updateProfile, viewerForAccount,
} from "@/lib/community/auth";
import {
  addComment, createPost, deleteComment, deletePost, editComment, editPost, readComments,
  readFeed, readSinglePost, setReaction, toggleBookmark, toggleCommentReaction,
} from "@/lib/community/feed";
import {
  modUpdatePost, modUpdateUser, readAdminStats, readAuditLogs, readModPosts, readModUsers,
  readReports, reportContent, resolveReport,
} from "@/lib/community/moderation";
import { markNotificationsRead, readNotifications } from "@/lib/community/notifications";
import { checkOrigin, CommunityError, requestAddress } from "@/lib/community/security";
import { communityCookieName, communityCookieOptions } from "@/lib/community/server";
import { addWebsitePosts } from "@/lib/community/website-posts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const preferredRegion = ["iad1"];

const cookieName = communityCookieName;
const cookieOptions = communityCookieOptions;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Cross-Origin-Resource-Policy": "same-origin",
      Vary: "Origin, Cookie",
    },
  });
}

function failure(error: unknown) {
  if (error instanceof CommunityError) return json({ error: error.message }, error.status);
  const tag = error instanceof Error
    ? `${error.name}${"code" in error && typeof (error as { code?: unknown }).code === "string" ? `:${(error as { code: string }).code}` : ""}`
    : "UnknownError";
  console.error("[community] request failed", tag);
  return json({ error: "The community service is temporarily unavailable." }, 503);
}

async function readInput(request: NextRequest): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json" || !request.body) {
    throw new CommunityError(415, "Use a JSON request.");
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let data = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24_576) {
        await reader.cancel();
        throw new CommunityError(413, "The submitted payload is too large.");
      }
      data += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  let input: unknown;
  try {
    input = JSON.parse(data + decoder.decode());
  } catch {
    throw new CommunityError(400, "Invalid JSON.");
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new CommunityError(400, "Invalid request.");
  return input as Record<string, unknown>;
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(cookieName)?.value;
    const query = request.nextUrl.searchParams;
    const cursor = query.get("cursor");
    const view = query.get("view");

    switch (view) {
      case "session":
        return json({ viewer: await viewerForAccount(await accountFor(token)) });
      case "post": {
        const id = query.get("id");
        if (!id) throw new CommunityError(400, "Post ID is required.");
        const post = await readSinglePost(id, token);
        if (!post) throw new CommunityError(404, "Discussion not found.");
        return json({ post });
      }
      case "comments":
        return json(await readComments(query.get("post"), cursor, token, query.get("sort")));
      case "members":
        return json(await readMembersDirectory({
          q: query.get("q"),
          role: query.get("role"),
          location: query.get("location"),
          skill: query.get("skill"),
        }, cursor, token));
      case "profile": {
        const profile = await readPublicProfile(query.get("username") ?? "", token);
        if (!profile) throw new CommunityError(404, "Member not found.");
        return json({ profile });
      }
      case "notifications": {
        const account = await memberFor(token);
        return json(await readNotifications(account.id, query.get("unread") === "1", cursor));
      }
      case "sessions":
        return json({ items: await listSessions(token) });
      case "export":
        return json(await exportMyData(token));
      case "reports":
        return json(await readReports(token, cursor));
      case "modStats":
        return json({ stats: await readAdminStats(token) });
      case "modPosts":
        return json(await readModPosts(token, cursor));
      case "modUsers":
        return json(await readModUsers(token, query.get("q"), cursor));
      case "auditLogs":
        return json(await readAuditLogs(token, cursor));
      default:
        return json(await readFeed({
          pillar: query.get("pillar"),
          sort: query.get("sort"),
          cursor,
          token,
          search: query.get("q"),
          tag: query.get("tag"),
          intent: query.get("intent"),
          location: query.get("location"),
          authorUsername: query.get("author"),
          view,
          ip: requestAddress(request.headers),
          limit: query.get("limit") ? Number(query.get("limit")) || undefined : undefined,
        }));
    }
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request.headers.get("origin"));
    const input = await readInput(request);
    const token = request.cookies.get(cookieName)?.value;
    const ip = requestAddress(request.headers);

    switch (input.action) {
      case "requestPasswordCode":
        return json(await requestPasswordCode(input.email, input.purpose, ip));
      case "signInWithPassword": {
        const session = await signInWithPassword(input.email, input.password, ip, token);
        const response = json({ viewer: session.viewer });
        response.cookies.set(cookieName, session.token, { ...cookieOptions, maxAge: session.age / 1000 });
        return response;
      }
      case "completePassword": {
        const { session } = await completePassword(
          input.email, input.purpose, input.challenge, input.code, input.password, ip, token,
        );
        const response = json({ viewer: session?.viewer ?? null });
        if (session) response.cookies.set(cookieName, session.token, { ...cookieOptions, maxAge: session.age / 1000 });
        return response;
      }
      case "setupProfile": {
        const viewer = await setupProfile(token, input.name, input.username, input);
        const response = json({ viewer });
        if (token) response.cookies.set(cookieName, token, { ...cookieOptions, maxAge: sessionAge / 1000 });
        return response;
      }
      case "updateProfile":
        return json({ viewer: await updateProfile(token, input) });
      case "updatePreferences":
        return json({ viewer: await updatePreferences(token, input) });
      case "changePassword":
        await changePassword(token, input.currentPassword, input.newPassword, ip);
        return json({ ok: true });
      case "requestEmailChange":
        return json(await requestEmailChange(token, input.newEmail, input.currentPassword, ip));
      case "confirmEmailChange":
        await confirmEmailChange(token, input.challenge, input.newEmail, input.code);
        return json({ ok: true });
      case "revokeOtherSessions":
        await revokeOtherSessions(token);
        return json({ ok: true });
      case "deactivateAccount": {
        await deactivateAccount(token, input.currentPassword);
        const response = json({ ok: true });
        response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
        return response;
      }
      case "deleteAccount": {
        await deleteAccount(token, input.currentPassword);
        const response = json({ ok: true });
        response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
        return response;
      }
      case "signOut": {
        await signOut(token);
        const response = json({ ok: true });
        response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
        return response;
      }
      case "post":
        return json(await createPost(token, input), 201);
      case "editPost":
        await editPost(token, input.postId, input);
        return json({ ok: true });
      case "deletePost":
        await deletePost(token, input.postId);
        return json({ ok: true });
      case "comment":
        return json(await addComment(token, input.postId, input.body, input.parentId), 201);
      case "editComment":
        await editComment(token, input.commentId, input.body);
        return json({ ok: true });
      case "deleteComment":
        await deleteComment(token, input.commentId);
        return json({ ok: true });
      case "reactComment":
        return json(await toggleCommentReaction(token, input.commentId));
      case "react":
        return json(await setReaction(token, input.postId, input.kind));
      case "bookmark":
        return json(await toggleBookmark(token, input.postId));
      case "report":
        await reportContent(token, input.postId, input.commentId, input.reason);
        return json({ ok: true });
      case "markNotificationsRead": {
        const account = await memberFor(token);
        await markNotificationsRead(account.id, input.ids);
        return json({ ok: true });
      }
      case "addWebsitePosts":
        return json(await addWebsitePosts(token));
      case "resolveReport":
        await resolveReport(token, input.id, input.decision);
        return json({ ok: true });
      case "modPost":
        await modUpdatePost(token, input.postId, input.operation);
        return json({ ok: true });
      case "modUser":
        await modUpdateUser(token, input.userId, input.operation, input.role);
        return json({ ok: true });
      default:
        throw new CommunityError(400, "Unknown community action.");
    }
  } catch (error) {
    return failure(error);
  }
}
