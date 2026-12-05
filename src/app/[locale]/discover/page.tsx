import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCourseCatalog, getDistinctCourseCategories, type CourseCatalogFilters } from "@/lib/discovery";
import { DiscoverDeck, type CourseCatalogItem } from "@/components/discover/DiscoverDeck";
import { DiscoverFilters } from "@/components/discover/DiscoverFilters";
import { ResendVerificationButton } from "@/components/ResendVerificationButton";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - kurskatalog
// istället för swipe-flöde. Samma sök-via-URL-mönster som tidigare.
//
// RÄTTAD 2026-12-03 (tredje passet, på Christoffers begäran: "hur kommer
// kunder till kurserna?? denna är väl bara byggd så kursledare kan göra
// saker men inget annat") - krävde tidigare inloggning för att ens SE
// katalogen, vilket betyder att ingen potentiell deltagare någonsin
// kunde hitta en kurs utan att först skapa ett konto blint. Katalogen är
// nu publik (ingen inloggning krävs för att bläddra/söka) - bara
// "gå med"-steget kräver ett konto, se DiscoverDeck.tsx.

function parseFilters(searchParams: Record<string, string | string[] | undefined>): CourseCatalogFilters {
  const categoryRaw = searchParams.category;
  const locationTypeRaw = searchParams.locationType;
  const cityRaw = searchParams.city;
  const filters: CourseCatalogFilters = {};
  if (typeof categoryRaw === "string" && categoryRaw) filters.category = categoryRaw;
  if (locationTypeRaw === "ONLINE" || locationTypeRaw === "PHYSICAL") filters.locationType = locationTypeRaw;
  if (typeof cityRaw === "string" && cityRaw.trim()) filters.city = cityRaw.trim().slice(0, 100);
  return filters;
}

export default async function DiscoverPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const userId = await getSessionUserId();

  const filters = parseFilters(await searchParams);

  const [courses, categories, viewer] = await Promise.all([
    getCourseCatalog(filters),
    getDistinctCourseCategories(),
    userId
      ? prisma.user.findUnique({
          where: { id: userId },
          select: { emailVerified: true, isAdmin: true },
        })
      : Promise.resolve(null),
  ]);

  const e = await getTranslations("EmailVerification");

  // E-postverifieringskravet gäller bara den som faktiskt är inloggad -
  // en anonym besökare som bara bläddrar har ingen e-post att verifiera.
  if (userId && !viewer?.emailVerified) {
    return (
      <div className="min-h-screen px-6 py-10">
        <div className="max-w-md mx-auto">
          <AppHeader backHref="/dashboard" />
          <div className="border border-gold rounded-sm bg-surface-raised p-6 text-center">
            <p className="text-ivory mb-2">{e("verifiedRequiredTitle")}</p>
            <p className="text-sm text-ivory-muted mb-4">{e("verifiedRequiredBody")}</p>
            <ResendVerificationButton />
          </div>
          <AppFooter />
        </div>
      </div>
    );
  }

  const h = await getTranslations("Header");

  const items: CourseCatalogItem[] = courses.map((c: Awaited<ReturnType<typeof getCourseCatalog>>[number]) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    category: c.category,
    language: c.language,
    locationType: c.locationType,
    locationCity: c.locationCity,
    maxParticipants: c.maxParticipants,
    enrolledCount: c._count.enrollments,
    priceInfo: c.priceInfo,
    coverPhotoUrl: c.images[0]?.url ?? null,
    instructorName: c.instructor.displayName,
  }));

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-md mx-auto">
        <AppHeader
          backHref={userId ? "/dashboard" : "/"}
          rightNav={
            userId ? (
              <>
                <Link href="/matches" className="text-sm text-ivory-muted hover:text-gold">
                  {h("myCourses")}
                </Link>
                {viewer?.isAdmin && (
                  <Link href="/admin" className="text-sm text-gold hover:text-gold-bright">
                    {h("admin")}
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-ivory-muted hover:text-gold">
                  {h("login")}
                </Link>
                <Link href="/register" className="text-sm text-gold hover:text-gold-bright">
                  {h("register")}
                </Link>
              </>
            )
          }
        />
      </div>
      <div className="max-w-md mx-auto">
        <DiscoverFilters
          categories={categories}
          activeCategory={filters.category ?? null}
          activeLocationType={filters.locationType ?? null}
          activeCity={filters.city ?? null}
        />
      </div>
      <DiscoverDeck initialCourses={items} isLoggedIn={Boolean(userId)} />
      <div className="max-w-md mx-auto">
        <AppFooter />
      </div>
    </div>
  );
}
