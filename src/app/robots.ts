import type { MetadataRoute } from "next";

// TILLAGD 2026-12-24 (på Christoffers begäran: "vi fixar det med nu så
// den blir helt tillgänglig nu" - synlighet i Google/Bing var medvetet
// uppskjutet tills det riktiga Stripe-betalningstestet var klart, se
// claude/velvetine-status.md). Next.js App Router-konventionen: denna
// fil genererar automatiskt /robots.txt.
//
// Tillåter sökmotorer att indexera alla publika sidor (startsidan,
// kurskatalogen, enskilda kurssidor, priser, villkor) men blockerar
// inloggningskrävande/privata ytor (dashboard, admin, API) som ändå
// aldrig ska dyka upp i en sökträff.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/dashboard",
        "/matches",
        "/packages",
        "/profile",
        "/likes",
        "/visitors",
        "/calendar",
        "/verify-email",
        "/reset-password",
        "/forgot-password",
      ],
    },
    sitemap: "https://www.velvetine.app/sitemap.xml",
  };
}
