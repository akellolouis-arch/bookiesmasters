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
    sitemap: "https://www.bookiesmasters.com/sitemap.xml",
  };
}
