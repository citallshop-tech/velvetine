import { redirect } from "@/i18n/navigation";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - "Vem gillar
// dig" hörde till dejting-svep-flödet (prisma.swipe/prisma.match,
// borttagna ur schemat). Ingen kursplattforms-motsvarighet - en enkel
// redirect istället för att radera filen (går inte den här sessionen,
// ingen device_bash).
export default async function LikesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/matches", locale });
}
