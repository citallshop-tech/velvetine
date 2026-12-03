import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { ProfileEditForm } from "@/components/ProfileEditForm";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - profilfrågor/
// intressen/skrytprylar/ramar/bakgrunder borttagna tillsammans med
// deras modeller (Prompt, Interest, ShowcaseItem, StoreItem).
//
// FÖRENKLAD 2026-12-03 (andra passet, på Christoffers begäran) - selfie-
// identitetsverifiering (VerificationSelfie/User.verified) borttagen
// helt, se claude/velvetine-status.md.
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
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.photo.findMany({ where: { userId }, orderBy: { order: "asc" } }),
  ]);

  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const t = await getTranslations("Profile");

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="max-w-lg mx-auto">
        <AppHeader backHref="/dashboard" />

        <h1 className="font-display text-2xl text-ivory mb-2">{t("title")}</h1>
        <p className="text-ivory-muted mb-8">{t("subtitle")}</p>

        <ProfileEditForm
          displayName={user.displayName}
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
