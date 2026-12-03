import { redirect } from "@/i18n/navigation";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - den publika
// "visa någon annans dejtingprofil"-sidan (bodyType/hairColor/gender/
// prompts/showcase/intressen m.m.) finns inte längre i schemat, och
// ingen länk pekar hit längre (se matches/[matchId]/page.tsx som visar
// kursledarens namn direkt istället). Redirect istället för att radera
// filen (går inte den här sessionen, ingen device_bash).
export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ locale: string; userId: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/discover", locale });
}
