import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { CreateCourseForm } from "@/components/CreateCourseForm";
import { Link } from "@/i18n/navigation";

// NY 2026-12-03 (se claude/velvetine-status.md) - ny route (ingen
// rimlig dejting-motsvarighet att återanvända). Kräver ett aktivt
// kursledarabonnemang (samma kontroll som i api/courses/route.ts).
export default async function CreateCoursePage({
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
  const t = await getTranslations("CreateCourse");
  const h = await getTranslations("Header");

  // RÄTTAD 2026-12-23 - samma admin-bypass som api/courses/route.ts
  // fick tidigare (se den filen för bakgrund och Christoffers eget
  // admin-/testkonto som annars blockeras trots att UI:t visar en
  // nivå).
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
        <AppHeader backHref="/matches" backLabel={h("myCourses")} />
        <h1 className="font-display text-2xl text-ivory mb-1">{t("title")}</h1>
        <p className="text-sm text-ivory-muted mb-6">{t("subtitle")}</p>
        <CreateCourseForm />
        <AppFooter />
      </div>
    </div>
  );
}
