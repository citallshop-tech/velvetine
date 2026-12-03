import { redirect } from "@/i18n/navigation";

// BORTTAGEN 2026-12-03 (se claude/velvetine-status.md) - butiken
// (StoreItem-modellen) hörde till dejting-"flex"-konceptet och finns
// inte längre i schemat. Redirect istället för att radera filen (går
// inte den här sessionen, ingen device_bash). AppFooter.tsx länkar hit
// fortfarande - det är en separat, mindre städning kvar.
export default async function ButikInfoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect({ href: "/", locale });
}
