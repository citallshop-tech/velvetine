import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { pickLocalized, localeToIntlTag } from "@/lib/localizedField";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { getSessionUserId } from "@/lib/auth";

// This page reads login state per visitor - without this, Next.js could
// statically render it once (with no session) and serve that same
// "logged out" version to everyone, regardless of who's actually visiting.
export const dynamic = "force-dynamic";

// Perks aren't stored in the database - they're implemented in code
// logic (course creation limits, catalog placement, etc). This list is
// the human-readable summary of that logic, kept here in one place so
// it can be updated deliberately alongside the code that implements
// each perk, rather than drifting out of sync silently.
//
// Pivoterad 2026-12-03 (se claude/velvetine-status.md) från dejting-
// nivåer (boost/inkognito/läskvitto osv) till kursledarplaner. De här
// texterna är medvetet allmänt hållna kring maxActiveCourses (se
// Tier-modellen i schema.prisma) snarare än hårdkodade siffror, så de
// inte kan hamna i otakt med ett framtida seed-script.
//
// FÖRENKLAD 2026-12-03 (andra passet, på Christoffers begäran: "det är
// ju våran månads avgift inte någon lyx grej") - 5 "lyx-klubb"-nivåer
// med ansökningskrav ersatta med 3 enkla nivåer utan ansökningskrav, se
// prisma/migrate-tiers-lower-pricing.ts för databasändringen.
const PERKS_BY_LEVEL: Record<number, { sv: string[]; en: string[]; de: string[]; es: string[] }> = {
  1: {
    sv: ["Skapa och driv en kurs i taget", "Gruppchatt och videosamtal ingår", "Du sätter själv antal deltagare och pris"],
    en: ["Create and run one course at a time", "Group chat and video calls included", "You set your own participant limit and price"],
    de: ["Erstelle und leite einen Kurs gleichzeitig", "Gruppenchat und Videoanrufe inklusive", "Du legst selbst Teilnehmerzahl und Preis fest"],
    es: ["Crea y gestiona un curso a la vez", "Chat grupal y videollamadas incluidos", "Tú decides el límite de participantes y el precio"],
  },
  2: {
    sv: ["Allt i Start", "Upp till 5 aktiva kurser samtidigt", "Privata meddelanden inom gruppen"],
    en: ["Everything in Start", "Up to 5 active courses at once", "Private messages within the group"],
    de: ["Alles aus Start", "Bis zu 5 aktive Kurse gleichzeitig", "Private Nachrichten innerhalb der Gruppe"],
    es: ["Todo lo de Inicio", "Hasta 5 cursos activos a la vez", "Mensajes privados dentro del grupo"],
  },
  3: {
    sv: ["Allt i Standard", "Obegränsat antal aktiva kurser", "Prioriterad plats i kurskatalogen"],
    en: ["Everything in Standard", "Unlimited active courses", "Priority placement in the course catalog"],
    de: ["Alles aus Standard", "Unbegrenzt viele aktive Kurse", "Bevorzugte Platzierung im Kurskatalog"],
    es: ["Todo lo de Estándar", "Cursos activos ilimitados", "Ubicación prioritaria en el catálogo de cursos"],
  },
};

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isLoggedIn = Boolean(await getSessionUserId());
  const t = await getTranslations("Pricing");

  const tiers = await prisma.tier.findMany({ orderBy: { level: "asc" } });
  const priceFormatter = new Intl.NumberFormat(localeToIntlTag(locale));

  return (
    <div className="min-h-screen px-8 md:px-16 py-12">
      <AppHeader logoHref="/" backHref={isLoggedIn ? "/dashboard" : "/"} />

      <div className="max-w-2xl">
        <h1 className="font-display text-3xl text-ivory mb-2">{t("title")}</h1>
        <p className="text-ivory-muted mb-12">{t("subtitle")}</p>

        <div className="flex flex-col gap-6">
          {tiers.map((tier) => {
            const perks = PERKS_BY_LEVEL[tier.level];
            const perkList =
              locale === "en" || locale === "de" || locale === "es" ? perks?.[locale] : perks?.sv;

            return (
              <div key={tier.id} className="border border-border rounded-sm bg-surface p-6">
                <div className="flex items-baseline justify-between mb-1">
                  <h2 className="text-ivory text-xl">
                    {pickLocalized(locale, tier.name, tier.nameEn, tier.nameDe, tier.nameEs)}
                  </h2>
                  <span className="text-gold">
                    {priceFormatter.format(tier.priceMonthlySek / 100)} {t("perMonth")}
                  </span>
                </div>
                {tier.requiresApplication && (
                  <p className="text-xs text-ivory-muted mb-3">{t("requiresApplication")}</p>
                )}
                <ul className="text-sm text-ivory-muted space-y-1 mt-3">
                  {perkList?.map((perk) => (
                    <li key={perk}>• {perk}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-10">
          <Link href={isLoggedIn ? "/upgrade" : "/register"} className="text-gold hover:text-gold-bright">
            {isLoggedIn ? t("ctaLoggedIn") : t("cta")} →
          </Link>
        </div>

        <AppFooter />
      </div>
    </div>
  );
}
