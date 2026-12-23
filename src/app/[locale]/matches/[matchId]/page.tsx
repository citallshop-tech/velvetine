import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { CourseDetailClient } from "@/components/CourseDetailClient";
import { ShareCourseButton } from "@/components/ShareCourseButton";
import { CourseGallery } from "@/components/CourseGallery";
import { CourseReviews } from "@/components/CourseReviews";
import { CourseJoinCodeManager } from "@/components/CourseJoinCodeManager";

// NY 2026-12-04 (på Christoffers fråga: kan kursledare dela kursinfo på
// sociala medier?) - ger varje kurssida sin egen titel/beskrivning/bild
// när länken delas på Facebook, X, Messenger osv, istället för att bara
// visa den generiska "Velvetine"-texten för alla sidor.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ matchId: string }>;
}): Promise<Metadata> {
  const { matchId: courseId } = await params;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { instructor: { select: { displayName: true } } },
  });
  if (!course) return {};

  const description =
    course.description?.slice(0, 200) ||
    `En kurs av ${course.instructor.displayName} på Velvetine.`;
  const title = `${course.title} – Velvetine`;

  return {
    title,
    description,
    openGraph: {
      title: course.title,
      description,
      type: "website",
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }],
    },
    twitter: {
      card: "summary",
      title: course.title,
      description,
    },
  };
}

// OMSKRIVEN 2026-12-23 (på Christoffers uttryckliga begäran: "själva
// kurs sidan ska inte vara för alla den ska enbart vara för deltagare")
// - DEN HÄR sidan är nu HELT STÄNGD för alla utom kursledaren och
// godkända (ACTIVE) deltagare. All allmän kursinfo (beskrivning,
// schema, pris, kontaktuppgifter, bilder, recensioner, "Begär att gå
// med"/kurskod-formuläret) flyttades till den publika sidan
// /courses/[courseId] (se den filen) - den som inte har access hit
// skickas dit automatiskt istället för att se en delvis låst variant
// av den här sidan. Det var tidigare möjligt (av misstag) att se hela
// kursbeskrivningen/bilderna här utan att vara inloggad överhuvudtaget
// - nu kommer man hit ENDAST via godkänd kod eller kursledarens
// godkännande.
export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; matchId: string }>;
}) {
  const { locale, matchId: courseId } = await params;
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
  const enrollment =
    isInstructor || !userId
      ? null
      : await prisma.enrollment.findUnique({
          where: { courseId_userId: { courseId, userId } },
        });

  const hasAccess = isInstructor || enrollment?.status === "ACTIVE";

  // Ingen access -> hela kursrummet är stängt. Skicka till den publika
  // infosidan istället (där kurskod/förfrågan hanteras), visa inget
  // härifrån alls - annars kan vem som helst se innehållet bara genom
  // att öppna länken.
  if (!hasAccess || !userId) {
    redirect({ href: `/courses/${courseId}`, locale });
    return;
  }

  const h = await getTranslations("Header");
  const c = await getTranslations("Course");

  const me = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } });

  const messages = await prisma.courseMessage.findMany({
    where: { courseId },
    orderBy: { createdAt: "asc" },
    include: { sender: { select: { displayName: true } } },
  });
  const initialMessages = messages.map((m) => ({
    id: m.id,
    content: m.content,
    imageUrl: m.imageUrl,
    senderId: m.senderId,
    senderName: m.sender.displayName,
    createdAt: m.createdAt.toISOString(),
  }));
  await prisma.enrollment.updateMany({
    where: { courseId, userId },
    data: { lastReadAt: new Date() },
  });

  return (
    <div className="min-h-screen flex flex-col px-6 pt-10">
      <div className="max-w-md mx-auto w-full">
        <AppHeader
          backHref="/matches"
          backLabel={h("myCourses")}
          rightNav={
            <span className="text-ivory text-sm truncate max-w-[50%]">{course.title}</span>
          }
        />
        <div className="mb-4">
          <ShareCourseButton title={course.title} url={`/courses/${courseId}`} />
          {/* TILLAGD 2026-12-23 (hittad via test) - kursledaren hamnade
              alltid här i kursrummet om hen öppnade sin egen publika
              kurssida, och kunde därför aldrig se exakt vad en spekulant
              ser (bilder, recensioner, beskrivning) utan att logga ut
              eller öppna ett inkognitofönster. ?preview=1 på den publika
              sidan hoppar nu över den omdirigeringen just för hen. */}
          {isInstructor && (
            <Link
              href={`/courses/${courseId}?preview=1`}
              className="text-xs text-ivory-muted hover:text-gold mt-1 inline-block"
            >
              {c("previewAsVisitor")}
            </Link>
          )}
        </div>

        {/* TILLAGD 2026-12-23 (på Christoffers begäran: "det finns inget
            som man kan välja finns på plats och adressen eller finns
            online ... det är inte säkert att de har sina kurser här
            utan kanske har dem på plats") - platsen gick att sätta på
            kursen, men den faktiska adressen visades aldrig NÅGONSTANS,
            inte ens här i kursrummet för godkända deltagare - en
            deltagare i en fysisk kurs hade alltså ingen aning om VAR de
            skulle dyka upp. videoCallUrl för en ONLINE-kurs hanteras
            redan separat (CourseVideoCall i CourseDetailClient). */}
        {course.locationType === "PHYSICAL" && (course.locationCity || course.locationAddress) && (
          <div className="border border-gold/40 rounded-sm bg-surface-raised p-3 mb-4">
            <p className="text-xs text-gold mb-1">📍 {c("locationAddressLabel")}</p>
            <p className="text-sm text-ivory">
              {[course.locationCity, course.locationAddress].filter(Boolean).join(" - ")}
            </p>
          </div>
        )}
      </div>

      {isInstructor && <CourseJoinCodeManager courseId={courseId} />}

      <CourseGallery courseId={courseId} isInstructor={isInstructor} />
      <CourseReviews courseId={courseId} isInstructor={isInstructor} />

      <CourseDetailClient
        courseId={courseId}
        currentUserId={userId}
        currentUserName={me?.displayName ?? "Du"}
        isInstructor={isInstructor}
        instructorId={course.instructorId}
        instructorName={course.instructor.displayName}
        videoCallUrl={course.videoCallUrl}
        initialMessages={initialMessages}
      />

      <div className="max-w-md mx-auto w-full">
        <AppFooter />
      </div>
    </div>
  );
}
