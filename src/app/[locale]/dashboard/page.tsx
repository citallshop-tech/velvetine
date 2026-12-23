import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reactivateIfExpired } from "@/lib/suspension";
import { pickLocalized } from "@/lib/localizedField";
import { LogoutButton, AccountClosureSection } from "@/components/AccountActions";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { NotificationToggle } from "@/components/NotificationToggle";
import { UpdatePaymentButton } from "@/components/UpdatePaymentButton";
import { ResendVerificationButton } from "@/components/ResendVerificationButton";
import { NavBadge } from "@/components/NavBadge";
import { getUnreadCourseMessagesCount, getUnreadDirectMessagesCount } from "@/lib/unread";
import { InstructorCalendar } from "@/components/InstructorCalendar";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - dashboard för
// kursplattformen istället för dejting. Boost/Inkognito/Butik/Vem-gillar-
// dig/Besökare är alla borttagna (hörde till dejting-"flex"-koncept som
// inte längre finns i schemat - se IncognitoToggle.tsx/BoostButton.tsx,
// som finns kvar som oanvänd, död kod eftersom filer inte kan raderas
// den här sessionen).
export default async function DashboardPage({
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

  let user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tier: true },
  });

  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  user = await reactivateIfExpired(user);

  if (user.accountStatus !== "ACTIVE") {
    redirect({ href: "/login", locale });
    return;
  }

  const t = await getTranslations("Dashboard");
  const h = await getTranslations("Header");
  const e = await getTranslations("EmailVerification");
  const u = await getTranslations("Upgrade");

  const [unreadCourses, unreadDirect, taughtCourses] = await Promise.all([
    getUnreadCourseMessagesCount(userId),
    getUnreadDirectMessagesCount(userId),
    prisma.course.findMany({
      where: { instructorId: userId },
      select: {
        id: true,
        title: true,
        _count: { select: { enrollments: { where: { status: "PENDING" } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="min-h-screen px-8 md:px-16 py-12">
      <AppHeader
        rightNav={
          <>
            <Link href="/discover" className="text-sm text-ivory-muted hover:text-gold">
              {h("browse")}
            </Link>
            <Link href="/matches" className="text-sm text-ivory-muted hover:text-gold flex items-center">
              {h("myCourses")}
              <NavBadge count={unreadCourses + unreadDirect} />
            </Link>
            {user.isAdmin && (
              <Link href="/admin" className="text-sm text-gold hover:text-gold-bright">
                {h("admin")}
              </Link>
            )}
            <LogoutButton />
          </>
        }
      />

      <main className="flex flex-col xl:flex-row gap-10 items-start">
      <div className="max-w-2xl w-full">
        {user.subscriptionStatus === "PAST_DUE" && (
          <div className="border border-gold-bright rounded-sm bg-surface-raised p-4 mb-8 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-ivory">{u("paymentFailedTitle")}</p>
              <p className="text-xs text-ivory-muted mt-1">{u("paymentFailedBody")}</p>
            </div>
            <UpdatePaymentButton />
          </div>
        )}

        {!user.emailVerified && (
          <div className="border border-gold rounded-sm bg-surface-raised p-4 mb-8 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-ivory">{e("bannerText")}</p>
            <ResendVerificationButton />
          </div>
        )}

        <h1 className="font-display text-3xl text-ivory mb-2">
          {t("greeting", { name: user.displayName })}
        </h1>
        <p className="text-ivory-muted mb-10">{user.email}</p>

        <section className="border border-border rounded-sm p-6 bg-surface mb-10">
          <h2 className="text-ivory mb-2">{t("tierSectionTitle")}</h2>
          {user.tier ? (
            <p className="text-gold mb-3">{pickLocalized(locale, user.tier.name, user.tier.nameEn, user.tier.nameDe, user.tier.nameEs)}</p>
          ) : (
            <p className="text-ivory-muted mb-3">{t("noTier")}</p>
          )}
          <Link href="/upgrade" className="text-sm text-gold hover:text-gold-bright">
            {t("upgradeLink")} →
          </Link>
        </section>

        <section className="mb-10 flex flex-col gap-2">
          <Link href="/profile" className="text-gold hover:text-gold-bright">
            {t("editProfile")} →
          </Link>
          <Link href="/matches" className="text-gold hover:text-gold-bright">
            {h("myCourses")} →
          </Link>
          <Link href="/calendar" className="text-gold hover:text-gold-bright">
            📅 Kalender →
          </Link>
          <Link href="/courses/create" className="text-gold hover:text-gold-bright">
            {t("createCourseLink")} →
          </Link>
          <Link href="/packages" className="text-gold hover:text-gold-bright">
            {t("managePackagesLink")} →
          </Link>
        </section>

        <NotificationToggle />

        <AccountClosureSection />

        <AppFooter />
      </div>

      {/* TILLAGD 2026-12-23 (på Christoffers begäran: "det borde vara
          lätt och smidigt att de kalendern direkt på första sidan") -
          kalendern inbäddad direkt här, inte bara en länk till en
          separat sida. Visas bara för den som faktiskt håller i minst
          en kurs - en ren deltagare har ingen användning för den. */}
      {taughtCourses.length > 0 && (
        <div className="w-full xl:w-[32rem] shrink-0">
          <h2 className="text-ivory mb-3">📅 Kalender</h2>
          <InstructorCalendar
            initialCourses={taughtCourses.map((c) => ({ id: c.id, title: c.title, pendingCount: c._count.enrollments }))}
          />
        </div>
      )}
      </main>
    </div>
  );
}
