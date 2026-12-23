import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { ShareCourseInline } from "@/components/ShareCourseInline";
import { PackageRedeemForm } from "@/components/PackageRedeemForm";
import { CalendarSubscribeButton } from "@/components/CalendarSubscribeButton";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - "Mina kurser"
// istället för en-mot-en matchlista. Tre sektioner: kurser jag HÅLLER I
// (med antal väntande förfrågningar som en badge), kurser jag ÄR MED I
// (aktiv deltagare), och egna väntande förfrågningar.
export default async function MyCoursesPage({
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

  const [taught, enrollments] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId: userId },
      include: { _count: { select: { enrollments: { where: { status: "PENDING" } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.findMany({
      where: { userId, status: { in: ["ACTIVE", "PENDING"] } },
      include: {
        course: { include: { instructor: { select: { displayName: true } } } },
        session: true,
      },
      orderBy: { requestedAt: "desc" },
    }),
  ]);

  const t = await getTranslations("Matches");
  const h = await getTranslations("Header");

  const activeEnrollments = enrollments.filter((e) => e.status === "ACTIVE");
  const pendingEnrollments = enrollments.filter((e) => e.status === "PENDING");

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-md mx-auto">
        <AppHeader
          backHref="/dashboard"
          rightNav={
            <Link href="/discover" className="text-sm text-ivory-muted hover:text-gold">
              {h("browse")}
            </Link>
          }
        />
      </div>

      <div className="max-w-md mx-auto mb-6 flex flex-col gap-2">
        <Link
          href="/courses/create"
          className="block w-full text-center py-3 rounded-sm border border-gold text-gold hover:bg-gold/10 transition-colors text-sm"
        >
          {t("createCourse")}
        </Link>
        {taught.length > 0 && (
          <>
            <Link
              href="/calendar"
              className="block w-full text-center py-2 rounded-sm text-ivory-muted hover:text-gold transition-colors text-xs"
            >
              📅 Kalender
            </Link>
            <Link
              href="/packages"
              className="block w-full text-center py-2 rounded-sm text-ivory-muted hover:text-gold transition-colors text-xs"
            >
              Hantera paket
            </Link>
          </>
        )}
      </div>

      <div className="max-w-md mx-auto mb-6">
        <PackageRedeemForm />
        <CalendarSubscribeButton />
      </div>

      <div className="max-w-md mx-auto flex flex-col gap-8">
        {taught.length > 0 && (
          <section>
            <p className="text-sm text-ivory-muted mb-2">{t("coursesITeach")}</p>
            <div className="flex flex-col gap-3">
              {taught.map((course) => (
                <div
                  key={course.id}
                  className="border border-border rounded-sm bg-surface p-4 flex items-center justify-between gap-3 hover:border-gold transition-colors"
                >
                  <Link href={`/matches/${course.id}`} className="min-w-0 flex-1">
                    <p className="text-ivory truncate">{course.title}</p>
                    <p className="text-xs text-ivory-muted">{t(`status.${course.status}`)}</p>
                  </Link>
                  <div className="flex items-center gap-3 shrink-0">
                    {course._count.enrollments > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gold text-ink font-medium">
                        {course._count.enrollments}
                      </span>
                    )}
                    <ShareCourseInline title={course.title} locale={locale} courseId={course.id} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <p className="text-sm text-ivory-muted mb-2">{t("coursesIAttend")}</p>
          <div className="flex flex-col gap-3">
            {activeEnrollments.map((e) => (
              <Link
                key={e.id}
                href={`/matches/${e.course.id}`}
                className="border border-border rounded-sm bg-surface p-4 hover:border-gold transition-colors"
              >
                <p className="text-ivory truncate">{e.course.title}</p>
                <p className="text-xs text-ivory-muted">{e.course.instructor.displayName}</p>
                {e.session && (
                  <p className="text-xs text-gold mt-1">
                    {e.session.startAt.toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Stockholm" })}
                  </p>
                )}
                {e.session?.participantNote && (
                  <p className="text-xs text-ivory-muted italic mt-0.5">{e.session.participantNote}</p>
                )}
              </Link>
            ))}
            {pendingEnrollments.map((e) => (
              <Link
                key={e.id}
                href={`/matches/${e.course.id}`}
                className="border border-border rounded-sm bg-surface-raised p-4 opacity-70"
              >
                <p className="text-ivory truncate">{e.course.title}</p>
                <p className="text-xs text-gold">{t("pendingApproval")}</p>
              </Link>
            ))}
            {activeEnrollments.length === 0 && pendingEnrollments.length === 0 && (
              <p className="text-ivory-muted text-center py-8">{t("empty")}</p>
            )}
          </div>
        </section>
      </div>
      <div className="max-w-md mx-auto">
        <AppFooter />
      </div>
    </div>
  );
}
