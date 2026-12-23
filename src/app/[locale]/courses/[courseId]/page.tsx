import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { JoinCourseButton } from "@/components/JoinCourseButton";
import { ShareCourseButton } from "@/components/ShareCourseButton";
import { CourseGallery } from "@/components/CourseGallery";
import { CourseReviews } from "@/components/CourseReviews";
import { RedeemCodeForm } from "@/components/RedeemCodeForm";

// NY 2026-12-23 (på Christoffers begäran: "själva kurs sidan ska inte
// vara för alla den ska enbart vara för deltagare. informationen och
// allt folk ska veta om kursen ska vara på utsidan på allmän sida där
// alla ser det") - DEN HÄR sidan är den publika, allmänna sidan: ingen
// inloggning krävs, visar all information en spekulant behöver
// (beskrivning, schema, pris, kontakt/betalinfo, bilder, recensioner,
// paket) men INGET av det faktiska kursinnehållet (chatt/material/
// video) - det ligger bara i kursrummet (matches/[matchId]), som bara
// är nåbart för godkända deltagare/kursledaren, se den filen.
//
// Härifrån kan en besökare antingen (a) mata in en kurskod de fått av
// kursledaren efter att ha betalat -> kommer in direkt, eller (b)
// skicka en förfrågan som kursledaren godkänner manuellt.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<Metadata> {
  const { courseId } = await params;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { instructor: { select: { displayName: true } } },
  });
  if (!course) return {};

  const description =
    course.description?.slice(0, 200) || `En kurs av ${course.instructor.displayName} på Velvetine.`;

  return {
    title: `${course.title} – Velvetine`,
    description,
    openGraph: {
      title: course.title,
      description,
      type: "website",
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }],
    },
    twitter: { card: "summary", title: course.title, description },
  };
}

export default async function PublicCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; courseId: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { locale, courseId } = await params;
  const { preview } = await searchParams;
  const userId = await getSessionUserId();

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { instructor: { select: { id: true, displayName: true } } },
  });

  if (!course) {
    redirect({ href: "/discover", locale });
    return;
  }

  const isInstructor = userId !== null && course.instructorId === userId;

  // Kursledaren själv, eller en som redan är godkänd deltagare, hör
  // hemma i kursrummet, inte på den här infosidan. UNDANTAG: kursledaren
  // kan be om ?preview=1 (länk från kursrummet) för att se exakt vad en
  // spekulant ser, utan att behöva logga ut eller öppna inkognitoläge.
  if (isInstructor && preview !== "1") {
    redirect({ href: `/matches/${courseId}`, locale });
    return;
  }
  const isPreviewing = isInstructor && preview === "1";
  const existingEnrollment = userId && !isPreviewing
    ? await prisma.enrollment.findUnique({ where: { courseId_userId: { courseId, userId } } })
    : null;
  if (existingEnrollment?.status === "ACTIVE") {
    redirect({ href: `/matches/${courseId}`, locale });
    return;
  }

  // En kurs som inte är publicerad (DRAFT) ska inte gå att hitta via
  // den publika sidan av någon utomstående - bara kursledaren ser
  // utkast (även i förhandsgranskning - annars kan hen aldrig se sidan
  // innan kursen publicerats).
  if (course.status !== "PUBLISHED" && !isPreviewing) {
    redirect({ href: "/discover", locale });
    return;
  }

  const coursePackages = await prisma.coursePackage.findMany({
    where: { instructorId: course.instructorId, active: true },
    orderBy: { createdAt: "asc" },
  });

  // TILLAGD 2026-12-23 (på Christoffers begäran: "9/10 lediga platser
  // på 1 juni, 5/15 lediga för 13 juni") - varje instruktörs egna
  // kurstillfällen listas bara under DERAS EGEN kurs publika sida
  // (frågan är redan courseId-scopad här, så ingen sammanblandning
  // mellan olika kursledares kurser kan ske).
  const upcomingSessions = await prisma.courseSession.findMany({
    where: { courseId, startAt: { gte: new Date() } },
    orderBy: { startAt: "asc" },
  });
  // ÄNDRAD 2026-12-23 - samma fix som i sessions/route.ts: filtrerad
  // relations-räkning (_count.where) kräver en preview-flagga vi inte
  // har, och kraschade Vercel-builden. Räknar aktiva anmälda per
  // tillfälle med en separat groupBy-fråga istället.
  const sessionCounts = await prisma.enrollment.groupBy({
    by: ["sessionId"],
    where: { courseId, status: "ACTIVE", sessionId: { not: null } },
    _count: { _all: true },
  });
  const countBySessionId = new Map(sessionCounts.map((c) => [c.sessionId as string, c._count._all]));
  const sessionRows = upcomingSessions.map((s) => {
    const capacity = s.capacity ?? course.maxParticipants;
    const spotsTaken = countBySessionId.get(s.id) ?? 0;
    return {
      id: s.id,
      startAt: s.startAt,
      capacity,
      spotsLeft: capacity === null ? null : Math.max(0, capacity - spotsTaken),
      publicNote: s.publicNote,
    };
  });

  const c = await getTranslations("Course");

  return (
    <div className="min-h-screen flex flex-col px-6 pt-10">
      <div className="max-w-md mx-auto w-full">
        <AppHeader
          backHref="/discover"
          rightNav={<span className="text-ivory text-sm truncate max-w-[50%]">{course.title}</span>}
        />
        <div className="mb-4">
          <p className="text-xs text-ivory-muted">
            {c("byInstructor", { name: course.instructor.displayName })}
          </p>
          <p className="text-sm text-gold mt-1">🌐 {c("language", { language: course.language })}</p>
          <p className="text-sm text-ivory-muted mt-1">{c("category", { category: course.category })}</p>
          {/* TILLAGD 2026-12-23 (på Christoffers begäran: "det finns
              inget som man kan välja finns på plats och adressen eller
              finns online ... det är inte säkert att de har sina
              kurser här utan kanske har dem på plats") - platsen gick
              att SÄTTA på kursen, men visades aldrig för en besökare
              någonstans. Full adress visas fortfarande bara i
              kursrummet för godkända deltagare (se matches/[matchId]) -
              här syns bara stad/online, så en spekulant vet vad de
              anmäler sig till innan de går med. */}
          <p className="text-sm text-ivory-muted mt-1">
            {course.locationType === "ONLINE"
              ? c("locationOnline")
              : c("locationPhysical", { city: course.locationCity ?? "" })}
          </p>
          {course.priceInfo && <p className="text-sm text-gold mt-1">{course.priceInfo}</p>}
          {course.scheduleInfo && <p className="text-sm text-ivory-muted mt-1">{course.scheduleInfo}</p>}
          <ShareCourseButton title={course.title} />
        </div>

        <div className="border border-border rounded-sm bg-surface p-4 mb-4">
          <p className="text-ivory-muted text-sm whitespace-pre-wrap">{course.description}</p>
        </div>

        {/* TILLAGD 2026-12-23 - paymentInfo fanns redan i databasen men
            visades aldrig någonstans. Det här är hur en spekulant faktiskt
            vet VEM de ska betala och HUR, innan de kan få en kod. */}
        {course.paymentInfo && (
          <div className="border border-gold/40 rounded-sm bg-surface-raised p-4 mb-4">
            <p className="text-sm text-gold mb-1">Så går anmälan till</p>
            <p className="text-ivory-muted text-sm whitespace-pre-wrap">{course.paymentInfo}</p>
          </div>
        )}

        {sessionRows.length > 0 && (
          <div className="border border-border rounded-sm bg-surface p-4 mb-4">
            <p className="text-xs text-ivory-muted mb-2">Kommande tillfällen</p>
            <ul className="flex flex-col gap-2">
              {sessionRows.map((s) => (
                <li key={s.id} className="text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-ivory">
                      {s.startAt.toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Stockholm" })}
                    </span>
                    {s.spotsLeft != null && (
                      <span className={s.spotsLeft === 0 ? "text-wine text-xs" : "text-gold text-xs"}>
                        {s.spotsLeft === 0 ? "Fullbokat" : `${s.spotsLeft}/${s.capacity} lediga platser`}
                      </span>
                    )}
                  </div>
                  {s.publicNote && <p className="text-xs text-ivory-muted italic mt-0.5">{s.publicNote}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {coursePackages.length > 0 && (
          <div className="border border-gold/30 rounded-sm bg-surface p-4 mb-4">
            <p className="text-xs text-ivory-muted mb-2">{c("packagesHeading")}</p>
            <div className="flex flex-col gap-2">
              {coursePackages.map((pkg) => (
                <div key={pkg.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-ivory text-sm">{pkg.title}</p>
                    <span className="text-gold text-sm">{pkg.priceInfo}</span>
                  </div>
                  {pkg.description && <p className="text-xs text-ivory-muted">{pkg.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <CourseGallery courseId={courseId} isInstructor={false} />
      <CourseReviews courseId={courseId} isInstructor={false} />

      <div className="max-w-md mx-auto w-full px-1 pb-10 flex flex-col gap-4">
        {isPreviewing && (
          <div className="border border-gold/40 rounded-sm bg-surface-raised p-4 text-center">
            <p className="text-ivory text-sm mb-2">{c("previewBanner")}</p>
            <Link
              href={`/matches/${courseId}`}
              className="text-gold hover:text-gold-bright text-sm"
            >
              {c("previewBackToRoom")}
            </Link>
          </div>
        )}

        {userId && !isPreviewing && (
          <RedeemCodeForm courseId={courseId} courseRoomHref={`/matches/${courseId}`} loggedIn />
        )}

        {!userId && (
          <div className="border border-border rounded-sm bg-surface p-4">
            <p className="text-ivory-muted text-sm mb-4">{c("paymentNotice")}</p>
            <Link
              href="/register"
              className="block w-full text-center py-3 rounded-sm bg-wine text-ivory hover:bg-wine-bright transition-colors text-sm"
            >
              {c("createAccountToJoin")}
            </Link>
            <p className="text-xs text-ivory-muted text-center mt-2">
              Redan ett konto?{" "}
              <Link href="/login" className="text-gold hover:text-gold-bright">
                Logga in
              </Link>
            </p>
          </div>
        )}

        {userId && !existingEnrollment && !isPreviewing && (
          <div className="border border-border rounded-sm bg-surface p-4">
            <p className="text-ivory-muted text-sm mb-2">
              Har du inte fått en kod än men vill fråga kursledaren om en plats?
            </p>
            <JoinCourseButton courseId={courseId} />
          </div>
        )}

        {existingEnrollment?.status === "PENDING" && (
          <div className="border border-gold/40 rounded-sm bg-surface-raised p-4 text-center">
            <p className="text-ivory">{c("requestPending")}</p>
          </div>
        )}

        {(existingEnrollment?.status === "REJECTED" || existingEnrollment?.status === "REMOVED") && (
          <div className="border border-border rounded-sm bg-surface p-4 text-center">
            <p className="text-ivory-muted text-sm">{c("requestDenied")}</p>
          </div>
        )}
      </div>

      <div className="max-w-md mx-auto w-full">
        <AppFooter />
      </div>
    </div>
  );
}
