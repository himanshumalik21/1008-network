import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    "/api/",
    "/community/settings",
    "/community/notifications",
    "/community/mod",
  ];
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: disallowed,
      },
    ],
    sitemap: "https://www.1008.network/sitemap.xml",
    host: "https://www.1008.network",
  };
}
