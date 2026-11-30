import type { MetadataRoute } from "next";

function origin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = origin();
  const paths = ["", "/projects", "/reporting", "/reports", "/automation", "/integrations", "/settings", "/login"];
  return paths.map((path) => ({
    url: `${base}${path || "/"}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.6,
  }));
}
