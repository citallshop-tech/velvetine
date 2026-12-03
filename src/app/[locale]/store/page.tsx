import { redirect } from "@/i18n/navigation";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - profilramar/
// chattfärger/bakgrunder/presenter+poäng hörde till dejting-"flex"-
// konceptet (StoreItem/GiftCreditPack/giftCredits m.m., borttagna ur
// schemat). Ingen kursplattforms-motsvarighet - en enkel redirect
// istället för att radera filen (går inte den här sessionen, ingen
// device_bash).
export default async function StorePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/dashboard", locale });
}
