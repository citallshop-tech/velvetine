import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pickLocalized } from "@/lib/localizedField";
import { calculateAge } from "@/lib/age";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { ProfileEditForm } from "@/components/ProfileEditForm";
import { VerificationUpload } from "@/components/VerificationUpload";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - profilfrågor/
// intressen/skrytprylar/ramar/bakgrunder borttagna tillsammans med
// deras modeller (Prompt, Interest, ShowcaseItem, StoreItem).
export default async function ProfileEditPage({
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

  const [user, photos] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { tier: true },
    }),
    prisma.photo.findMany({ where: { userId }, orderBy: { order: "asc" } }),
  ]);

  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const existingSelfie = await prisma.verificationSelfie.findUnique({ where: { userId } });

  const t = await getTranslations("Profile");

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-lg mx-auto">
        <AppHeader backHref="/dashboard" />

        <h1 className="font-display text-2xl text-ivory mb-2">{t("title")}</h1>
        <p className="text-ivory-muted mb-8">{t("subtitle")}</p>

        <section className="border border-border rounded-sm p-6 bg-surface mb-8">
          <h2 className="text-ivory mb-1">{t("verificationTitle")}</h2>
          <p className="text-sm text-ivory-muted mb-4">{t("verificationBody")}</p>
          <VerificationUpload initialStatus={existingSelfie?.status ?? "NONE"} />
        </section>

        <ProfileEditForm
          displayName={user.displayName}
          age={user.birthDate ? calculateAge(user.birthDate) : 0}
          tierName={user.tier ? pickLocalized(locale, user.tier.name, user.tier.nameEn, user.tier.nameDe, user.tier.nameEs) : null}
          tierLevel={user.tier?.level ?? null}
          verified={user.verified}
          initialBio={user.bio ?? ""}
          initialOccupation={user.occupation ?? ""}
          initialLocationCity={user.locationCity ?? ""}
          initialLocationCountry={user.locationCountry}
          initialPhotos={photos.map((p) => ({
            id: p.id,
            url: p.url,
            isPrimary: p.isPrimary,
          }))}
        />

        <AppFooter />
      </div>
    </div>
  );
}
