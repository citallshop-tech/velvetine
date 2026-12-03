import { prisma } from "@/lib/prisma";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - Velvetine byter
// från dejting-matchning till en kurskatalog. Den gamla filen rankade
// personer mot varandra (höjd/kroppsform/hårfärg/land); den nya hämtar
// PUBLICERADE kurser, filtrerade på kategori/plats/sökord, sorterade på
// boost (om satt) och sedan senast skapad.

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
      instructor: { select: { id: true, displayName: true, tier: true, verified: true } },
      _count: { select: { enrollments: { where: { status: "ACTIVE" } } } },
    },
    orderBy: [{ boostedUntil: "desc" }, { createdAt: "desc" }],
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
