import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";

// TILLAGD 2026-12-24 (på Christoffers begäran: "vi fixar det med nu så
// den blir helt tillgänglig nu" - se robots.ts för bakgrund). Next.js
// App Router-konventionen: denna fil genererar automatiskt
// /sitemap.xml, en gång per deploy (statisk vid byggtillfället - en ny
// publicerad kurs syns i sitemapen efter nästa driftsättning, inte
// omedelbart, vilket är helt normalt och gott nog för sökmotorer).
//
// Listar alla publika sidor (en gång per språk, eftersom varje språk
// har sin egen URL med /sv, /en, /de, /es-prefix) plus en rad per
// PUBLICERAD kurs, så Google/Bing hittar både plattformen själv och de
// enskilda kurserna.

const BASE_URL = "https://www.velvetine.app";

const STATIC_PATHS = ["", "/discover", "/priser", "/villkor", "/integritetspolicy", "/cookies"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PATHS) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${BASE_URL}/${locale}${path}`,
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : 0.7,
      });
    }
  }

  const courses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, updatedAt: true },
  });

  for (const course of courses) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${BASE_URL}/${locale}/courses/${course.id}`,
        lastModified: course.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
