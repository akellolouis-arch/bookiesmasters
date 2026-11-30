import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin/", "/login", "/debug/"],
      },
    ],
    sitemap: "https://bookiesmasters.com/sitemap.xml",
  };
}
