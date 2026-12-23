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
import { CalendarSubscribeButton } from "@/components/CalendarSubscribeButton";
import { InstallAppButton } from "@/components/InstallAppButton";

// OMSKRIVEN 2026-12-03 (se claude/velvetine-status.md) - dashboard för
// kursplattformen istället för dejting.
//
// OMSKRIVEN IGEN 2026-12-23 (på Christoffers uttryckliga begäran:
// "du ska mer eller mindre bara se en stor kalender när du loggar in
// och under där kan du ha det andra men din arbetsyta för att skapa
// kurserna och dela information") - kalendern är nu HUVUDYTAN, först
// och störst på sidan. Allt annat (nivå, profil-länkar, push-notiser,
// kontoinställningar) ligger i en mindre, lugnare sektion under.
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

      <main className="max-w-6xl">
        {/* TILLAGD 2026-12-23 (Christoffer: "man ska kunna ladda ner den
            på allt") - tydlig, synlig installationsruta högst upp, med
            plattformsspecifik logik (se InstallAppButton.tsx). */}
        <InstallAppButton />

        {user.subscriptionStatus === "PAST_DUE" && (
          <div className="border border-gold-bright rounded-sm bg-surface-raised p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-sm text-ivory">{u("paymentFailedTitle")}</p>
              <p className="text-xs text-ivory-muted mt-1">{u("paymentFailedBody")}</p>
            </div>
            <UpdatePaymentButton />
          </div>
        )}

        {!user.emailVerified && (
          <div className="border border-gold rounded-sm bg-surface-raised p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-ivory">{e("bannerText")}</p>
            <ResendVerificationButton />
          </div>
        )}

        <h1 className="font-display text-2xl text-ivory mb-1">
          {t("greeting", { name: user.displayName })}
        </h1>
        <p className="text-ivory-muted text-sm mb-6">{user.email}</p>

        {/* HUVUDYTAN - kalendern är nu det första och största du ser. */}
        <section className="mb-6">
          <InstructorCalendar
            initialCourses={taughtCourses.map((c) => ({ id: c.id, title: c.title, pendingCount: c._count.enrollments }))}
          />
        </section>

        {/* TILLAGD 2026-12-23 (på Christoffers begäran: "hur kopplar man
            kaländern till ens telefons kaländer samt måste det också
            stå tydligt att man kan göra det och hur") - tidigare bara
            en liten diskret textlänk på /matches, lätt att missa. Visas
            nu direkt här bredvid kalendern, med en alltid synlig
            förklaring (precis som "Så fungerar kalendern"-rutan), inte
            gömd bakom ett klick. */}
        <section className="mb-10">
          <CalendarSubscribeButton />
        </section>

        {/* Allt annat - lugnare, längre ner, mindre framträdande. */}
        <section className="border-t border-border pt-8 flex flex-col md:flex-row gap-8 flex-wrap">
          <div className="border border-border rounded-sm p-5 bg-surface min-w-[220px]">
            <h2 className="text-ivory text-sm mb-2">{t("tierSectionTitle")}</h2>
            {user.tier ? (
              <p className="text-gold text-sm mb-2">
                {pickLocalized(locale, user.tier.name, user.tier.nameEn, user.tier.nameDe, user.tier.nameEs)}
              </p>
            ) : (
              <p className="text-ivory-muted text-sm mb-2">{t("noTier")}</p>
            )}
            <Link href="/upgrade" className="text-xs text-gold hover:text-gold-bright">
              {t("upgradeLink")} →
            </Link>
          </div>

          <div className="flex flex-col gap-1.5 text-sm min-w-[180px]">
            <Link href="/profile" className="text-gold hover:text-gold-bright">
              {t("editProfile")} →
            </Link>
            <Link href="/matches" className="text-gold hover:text-gold-bright">
              {h("myCourses")} →
            </Link>
            <Link href="/packages" className="text-gold hover:text-gold-bright">
              {t("managePackagesLink")} →
            </Link>
          </div>

          <div className="min-w-[220px]">
            <NotificationToggle />
          </div>
        </section>

        <div className="mt-8">
          <AccountClosureSection />
        </div>

        <AppFooter />
      </main>
    </div>
  );
}
