import { NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;
  const paths = [
    "/",
    "/team",
    "/certifications",
    "/projects/industrial",
    "/projects/residential",
    "/projects/commercial",
    "/projects/infrastructure",
    "/contact",
  ];
  const urls = paths
    .map((path) => `  <url><loc>${origin}${path}</loc></url>`)
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
