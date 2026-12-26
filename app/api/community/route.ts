import { NextRequest, NextResponse } from "next/server";
import { accountFor, completePassword, publicViewer, requestPasswordCode, sessionAge, setupProfile, signInWithPassword, signOut } from "@/lib/community/auth";
import { addComment, createPost, readComments, readFeed, readReports, reportContent, resolveReport, setReaction } from "@/lib/community/feed";
import { addWebsitePosts } from "@/lib/community/website-posts";
import { checkOrigin, CommunityError, requestAddress } from "@/lib/community/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-1008-session" : "1008-local-session";
const cookieOptions = { httpOnly: true, sameSite: "lax", secure, path: "/" } as const;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function failure(error: unknown) {
  if (error instanceof CommunityError) return json({ error: error.message }, error.status);
  console.error("[community] request failed", error instanceof Error ? error.name : "UnknownError");
  return json({ error: "The community service is temporarily unavailable." }, 503);
}

async function readInput(request: NextRequest): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) {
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
      if (size > 16_384) {
        await reader.cancel();
        throw new CommunityError(413, "The submitted text is too long.");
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
    if (query.get("view") === "session") return json({ viewer: publicViewer(await accountFor(token)) });
    if (query.get("view") === "comments") return json(await readComments(query.get("post"), cursor, token));
    if (query.get("view") === "reports") return json(await readReports(token, cursor));
    return json(await readFeed(query.get("pillar"), query.get("sort"), cursor, token, query.get("q"), query.get("view") === "mine"));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request.headers.get("origin"));
    const input = await readInput(request);
    const token = request.cookies.get(cookieName)?.value;
    switch (input.action) {
      case "requestPasswordCode":
        return json(await requestPasswordCode(input.email, input.purpose, requestAddress(request.headers)));
      case "signInWithPassword": {
        const session = await signInWithPassword(input.email, input.password, requestAddress(request.headers), token);
        const response = json({ viewer: session.viewer });
        response.cookies.set(cookieName, session.token, { ...cookieOptions, maxAge: session.age / 1000 });
        return response;
      }
      case "completePassword": {
        const { session } = await completePassword(
          input.email, input.purpose, input.challenge, input.code, input.password, requestAddress(request.headers), token,
        );
        const response = json({ viewer: session?.viewer ?? null });
        if (session) response.cookies.set(cookieName, session.token, { ...cookieOptions, maxAge: session.age / 1000 });
        return response;
      }
      case "setupProfile": {
        const viewer = await setupProfile(token, input.name, input.username);
        const response = json({ viewer });
        if (token) response.cookies.set(cookieName, token, { ...cookieOptions, maxAge: sessionAge / 1000 });
        return response;
      }
      case "signOut": {
        await signOut(token);
        const response = json({ ok: true });
        response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
        return response;
      }
      case "post":
        return json(await createPost(token, input.pillar, input.title, input.body, input.hashtags), 201);
      case "comment":
        return json(await addComment(token, input.postId, input.body), 201);
      case "react":
        return json(await setReaction(token, input.postId, input.kind));
      case "report":
        await reportContent(token, input.postId, input.commentId, input.reason);
        return json({ ok: true });
      case "addWebsitePosts":
        return json(await addWebsitePosts(token));
      case "resolveReport":
        await resolveReport(token, input.id, input.decision);
        return json({ ok: true });
      default:
        throw new CommunityError(400, "Unknown community action.");
    }
  } catch (error) {
    return failure(error);
  }
}
