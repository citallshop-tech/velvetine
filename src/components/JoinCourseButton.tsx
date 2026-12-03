"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

// NY 2026-12-03 - "Begär att gå med"-knappen på kursdetaljsidan för den
// som ännu inte har någon Enrollment alls i kursen. Skapar en PENDING-
// förfrågan (se api/courses/[courseId]/enroll/route.ts) och laddar om
// sidan, som då visar "väntar på godkännande"-läget istället.
export function JoinCourseButton({ courseId }: { courseId: string }) {
  const t = useTranslations("Course");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/courses/${courseId}/enroll`, { method: "POST" });
    setLoading(false);
    if (res.ok) {
      router.refresh();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? t("joinFailed"));
    }
  }

  return (
    <div>
      {error && <p className="text-xs text-ivory-muted mb-2">{error}</p>}
      <button
        onClick={join}
        disabled={loading}
        className="w-full py-3 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
      >
        {loading ? t("requesting") : t("requestToJoin")}
      </button>
    </div>
  );
}
