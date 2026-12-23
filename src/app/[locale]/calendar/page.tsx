import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { InstructorCalendar } from "@/components/InstructorCalendar";

// NY 2026-12-23 (på Christoffers begäran: "det borde vara lätt och
// smidigt att de kalendern direkt på första sidan") - en egen,
// lättillgänglig kalendersida för kursledaren, länkad direkt från
// dashboarden och "Mina kurser". Visar alla sina kurstillfällen i en
// klickbar månadskalender istället för utspritt i varje kursrum.
export default async function CalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const userId = await getSessionUserId();
  if (!userId) {
    redirect({ href: "/login", locale });
    return;
  }

  const courses = await prisma.course.findMany({
    where: { instructorId: userId },
    select: {
      id: true,
      title: true,
      _count: { select: { enrollments: { where: { status: "PENDING" } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-3xl mx-auto">
        <AppHeader
          backHref="/dashboard"
          rightNav={
            <Link href="/matches" className="text-sm text-ivory-muted hover:text-gold">
              Mina kurser
            </Link>
          }
        />
        <h1 className="font-display text-2xl text-ivory mb-1 mt-4">Kalender</h1>
        <p className="text-ivory-muted text-sm mb-6">
          Klicka på ett datum för att lägga till ett kurstillfälle, eller se vilka som redan finns.
        </p>

        {courses.length === 0 ? (
          <div className="border border-border rounded-sm bg-surface p-6 text-center">
            <p className="text-ivory-muted text-sm mb-3">Du håller inte i några kurser än.</p>
            <Link href="/courses/create" className="text-gold hover:text-gold-bright text-sm">
              Skapa din första kurs →
            </Link>
          </div>
        ) : (
          <InstructorCalendar
            initialCourses={courses.map((c) => ({ id: c.id, title: c.title, pendingCount: c._count.enrollments }))}
          />
        )}

        <div className="mt-10">
          <AppFooter />
        </div>
      </div>
    </div>
  );
}
