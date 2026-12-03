import { redirect } from "@/i18n/navigation";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md): selfie-
// identitetsverifiering är en anti-catfishing-funktion från dejting-eran
// som en kursplattform inte behöver - borttagen helt, inte ombyggd. Sidan
// är en stub (inte raderad) eftersom den här sessionen inte kan radera
// filer på Christoffers dator. Länken i admin-navigationen är borttagen.
export default async function AdminVerificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/admin", locale });
}
