import { prisma } from "@/lib/prisma";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - Velvetine byter
// från dejting-matchning till en kurskatalog. Den gamla filen rankade
// personer mot varandra (höjd/kroppsform/hårfärg/land); den nya hämtar
// PUBLICERADE kurser, filtrerade på kategori/plats/sökord, sorterade på
// boost (om satt) och sedan senast skapad.
//
// RÄTTAD 2026-12-03 (andra passet, på Christoffers begäran: "vi ska
// inte lova saker vi inte kan göra") - /priser lovar att den översta
// kursledarplanen ("Obegränsad") ger "prioriterad plats i
// kurskatalogen", men sorteringen tog tidigare bara hänsyn till
// boostedUntil (en funktion som aldrig byggts klart med ett användar-
// gränssnitt) - ingen kurs fick faktiskt högre plats av sin kursledares
// plan. Tier.level är nu ett riktigt sorteringssteg (prisma stödjer
// orderBy genom en kedja av 1-till-1-relationer), så en kursledare på
// en högre plan (= högre level) hamnar faktiskt högre i katalogen.

export interface CourseCatalogFilters {
  category?: string;
  locationType?: "ONLINE" | "PHYSICAL";
  city?: string;
  query?: string; // fritextsökning i titel/beskrivning
}

const CATALOG_PAGE_SIZE = 40;

export async function getCourseCatalog(filters: CourseCatalogFilters = {}) {
  const where: Record<string, unknown> = {
    status: "PUBLISHED",
  };

  if (filters.category) {
    where.category = filters.category;
  }
  if (filters.locationType) {
    where.locationType = filters.locationType;
  }
  if (filters.city) {
    where.locationCity = { contains: filters.city, mode: "insensitive" };
  }
  if (filters.query) {
    where.OR = [
      { title: { contains: filters.query, mode: "insensitive" } },
      { description: { contains: filters.query, mode: "insensitive" } },
    ];
  }

  const courses = await prisma.course.findMany({
    where,
    include: {
      instructor: { select: { id: true, displayName: true, tier: true } },
      _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
      // TILLAGD 2026-12-04 (på Christoffers fråga om kursbilder) - den
      // FÖRSTA kursbilden (se CourseImage i schema.prisma) används som
      // omslagsbild i katalogen. Ersätter det gamla, aldrig använda
      // Course.coverPhotoUrl-fältet.
      images: { orderBy: { order: "asc" }, take: 1 },
    },
    orderBy: [
      { boostedUntil: "desc" },
      { instructor: { tier: { level: "desc" } } },
      { createdAt: "desc" },
    ],
    take: CATALOG_PAGE_SIZE,
  });

  return courses;
}

export async function getDistinctCourseCategories(): Promise<string[]> {
  const rows = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((r) => r.category);
}
