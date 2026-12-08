import { gunzipSync } from "node:zlib";
import { jimeiRelease } from "../../../data/jimei-acrylic-release";

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(jimeiRelease)
    .filter((path) => path !== "404.html")
    .map((path) => ({ path: path ? path.split("/") : [] }));
}

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  const key = path?.join("/") ?? "";
  const found = key !== "404.html" && Object.hasOwn(jimeiRelease, key);
  const [contentType, gzip, base64] = jimeiRelease[found ? key : "404.html"];
  const data = Buffer.from(base64, "base64");

  return new Response(new Uint8Array(gzip ? gunzipSync(data) : data), {
    status: found ? 200 : 404,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": found ? "public, max-age=0, must-revalidate" : "no-store",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
