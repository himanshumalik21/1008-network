import { cache } from "react";
import { cookies } from "next/headers";
import { accountFor, viewerForAccount } from "./auth";

const secure = process.env.NODE_ENV === "production";
export const communityCookieName = secure ? "__Host-1008-session" : "1008-local-session";
export const communityCookieOptions = { httpOnly: true, sameSite: "lax", secure, path: "/" } as const;

export async function getServerToken() {
  const store = await cookies();
  return store.get(communityCookieName)?.value;
}

export const getServerAccount = cache(async () => {
  const token = await getServerToken();
  return accountFor(token);
});

export const getServerViewer = cache(async () => {
  return viewerForAccount(await getServerAccount());
});
