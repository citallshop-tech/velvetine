import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { CoursePackageManager } from "@/components/CoursePackageManager";
import { Link } from "@/i18n/navigation";

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - kursledaren hanterar sina egna "kurspaket" här. Kräver
// ett aktivt kursledarabonnemang, samma kontroll som
// courses/create/page.tsx och api/packages/route.ts.
export default async function PackagesPage({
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

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const t = await getTranslations("Packages");

  // RÄTTAD 2026-12-23 (samma bugg som tidigare hittades i
  // api/courses/route.ts: "kurs som skapades i kalendern syntes inte
  // någonstans" - admin-/testkontot (Christoffers eget) har ingen
  // RIKTIG betald prenumeration trots att UI:t visar en nivå, och
  // blockerades här på samma sätt. Admin ska aldrig stoppas av
  // abonnemangskravet.
  if (!user?.isAdmin && (!user?.tierId || user.subscriptionStatus !== "ACTIVE")) {
    return (
      <div className="min-h-screen px-6 py-10">
        <div className="max-w-md mx-auto">
          <AppHeader backHref="/dashboard" />
          <div className="border border-gold rounded-sm bg-surface-raised p-6 text-center">
            <p className="text-ivory mb-3">{t("needsTierTitle")}</p>
            <Link href="/upgrade" className="text-gold hover:text-gold-bright">
              {t("needsTierLink")} →
            </Link>
          </div>
          <AppFooter />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-md mx-auto">
        <AppHeader backHref="/dashboard" />
        <h1 className="font-display text-2xl text-ivory mb-1">{t("title")}</h1>
        <p className="text-sm text-ivory-muted mb-6">{t("subtitle")}</p>
        <CoursePackageManager />
        <AppFooter />
      </div>
    </div>
  );
}
