import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { CourseDetailClient } from "@/components/CourseDetailClient";
import { JoinCourseButton } from "@/components/JoinCourseButton";
import { ShareCourseButton } from "@/components/ShareCourseButton";
import { CourseGallery } from "@/components/CourseGallery";
import { CourseReviews } from "@/components/CourseReviews";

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

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - kursdetaljsida
// istället för en-mot-en dejtingchatt. Rutten/mappnamnet "matches/[matchId]"
// är kvar oförändrat (ingen möjlighet att döpa om/flytta filer på
// användarens dator den här sessionen) - matchId-parametern innehåller nu
// ett courseId-värde. Sidan har flera lägen beroende på vem som tittar:
//   1. Kursledaren - kan hantera förfrågningar/deltagare, chatta, ringa.
//   2. Aktiv deltagare (ACTIVE) - full tillgång till chatt/video.
//   3. Väntande förfrågan (PENDING) - "väntar på godkännande".
//   4. Nekad/utkastad (REJECTED/REMOVED) - kan inte gå med igen själv.
//   5. Ingen förfrågan alls - kursinfo + "Begär att gå med".
//
// RÄTTAD 2026-12-03 (tredje passet, se discover/page.tsx) - krävde
// tidigare inloggning för att ens SE en kurs, vilket gjorde det omöjligt
// för en kursledare att dela en länk till sin egen kurs med en
// potentiell deltagare. Sidan är nu publik (läge 6 nedan); bara
// chatt/video och "gå med"-steget kräver ett konto.
//   6. Anonym besökare - kursinfo + "Skapa konto för att gå med".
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

  // TILLAGD 2026-12-04 (på Christoffers uttryckliga begäran: ska vara
  // klart FÖRE lansering) - kursledarens egna paketerbjudanden
  // ("3 kurser för 500 kr" osv), publikt synliga på ALLA den
  // kursledarens kurssidor - marknadsföring, ingen betalning processas.
  const coursePackages = await prisma.coursePackage.findMany({
    where: { instructorId: course.instructorId, active: true },
    orderBy: { createdAt: "asc" },
  });

  const isInstructor = userId !== null && course.instructorId === userId;
  const enrollment =
    isInstructor || !userId
      ? null
      : await prisma.enrollment.findUnique({
          where: { courseId_userId: { courseId, userId } },
        });

  const hasAccess = isInstructor || enrollment?.status === "ACTIVE";

  const h = await getTranslations("Header");
  const c = await getTranslations("Course");

  const me = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } })
    : null;

  let initialMessages: {
    id: string;
    content: string | null;
    imageUrl: string | null;
    senderId: string;
    senderName: string;
    createdAt: string;
  }[] = [];

  if (hasAccess) {
    const messages = await prisma.courseMessage.findMany({
      where: { courseId },
      orderBy: { createdAt: "asc" },
      include: { sender: { select: { displayName: true } } },
    });
    initialMessages = messages.map((m) => ({
      id: m.id,
      content: m.content,
      imageUrl: m.imageUrl,
      senderId: m.senderId,
      senderName: m.sender.displayName,
      createdAt: m.createdAt.toISOString(),
    }));
    if (userId) {
      await prisma.enrollment.updateMany({
        where: { courseId, userId },
        data: { lastReadAt: new Date() },
      });
    }
  }

  return (
    <div className="min-h-screen flex flex-col px-6 pt-10">
      <div className="max-w-md mx-auto w-full">
        <AppHeader
          backHref={userId ? "/matches" : "/discover"}
          backLabel={userId ? h("myCourses") : h("browse")}
          rightNav={
            <span className="text-ivory text-sm truncate max-w-[50%]">{course.title}</span>
          }
        />
        <div className="mb-4">
          <p className="text-xs text-ivory-muted">
            {c("byInstructor", { name: course.instructor.displayName })}
          </p>
          <p className="text-sm text-gold mt-1">🌐 {c("language", { language: course.language })}</p>
          {course.priceInfo && <p className="text-sm text-gold mt-1">{course.priceInfo}</p>}
          {course.scheduleInfo && <p className="text-sm text-ivory-muted mt-1">{course.scheduleInfo}</p>}
          <ShareCourseButton title={course.title} />
        </div>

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
                  {pkg.description && (
                    <p className="text-xs text-ivory-muted">{pkg.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <CourseGallery courseId={courseId} isInstructor={isInstructor} />
      <CourseReviews courseId={courseId} isInstructor={isInstructor} />

      {hasAccess && userId ? (
        <CourseDetailClient
          courseId={courseId}
          currentUserId={userId}
          currentUserName={me?.displayName ?? "Du"}
          isInstructor={isInstructor}
          videoCallUrl={course.videoCallUrl}
          initialMessages={initialMessages}
        />
      ) : (
        <div className="max-w-md mx-auto w-full px-1 pb-10">
          {!userId && (
            <div className="border border-border rounded-sm bg-surface p-4">
              <p className="text-ivory-muted text-sm mb-3">{course.description}</p>
              <p className="text-ivory-muted text-sm mb-4">{c("paymentNotice")}</p>
              <Link
                href="/register"
                className="block w-full text-center py-3 rounded-sm bg-wine text-ivory hover:bg-wine-bright transition-colors text-sm"
              >
                {c("createAccountToJoin")}
              </Link>
            </div>
          )}
          {userId && !enrollment && (
            <div className="border border-border rounded-sm bg-surface p-4">
              <p className="text-ivory-muted text-sm mb-3">{course.description}</p>
              <p className="text-ivory-muted text-sm mb-4">{c("paymentNotice")}</p>
              <JoinCourseButton courseId={courseId} />
            </div>
          )}
          {enrollment?.status === "PENDING" && (
            <div className="border border-gold/40 rounded-sm bg-surface-raised p-4 text-center">
              <p className="text-ivory">{c("requestPending")}</p>
            </div>
          )}
          {(enrollment?.status === "REJECTED" || enrollment?.status === "REMOVED") && (
            <div className="border border-border rounded-sm bg-surface p-4 text-center">
              <p className="text-ivory-muted text-sm">{c("requestDenied")}</p>
            </div>
          )}
        </div>
      )}

      <div className="max-w-md mx-auto w-full">
        <AppFooter />
      </div>
    </div>
  );
}
