import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/faq", "/demo", "/compare", "/privacy", "/terms"],
        disallow: ["/app/", "/api/", "/admin", "/s/", "/c/", "/j/", "/pay", "/onboarding"],
      },
    ],
    sitemap: "https://seal-eg.vercel.app/sitemap.xml",
  };
}
