"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// OMSKRIVEN 2026-12-03 - visar kurser i ett rutnät istället för ett
// swipe-flöde. Behåller filnamnet/komponentnamnet DiscoverDeck för att
// slippa ändra importen i discover/page.tsx, men innehållet är helt nytt.
//
// RÄTTAD 2026-12-03 (tredje passet, se discover/page.tsx) - katalogen är
// nu publik. isLoggedIn styr vad "gå med"-knappen gör: en inloggad
// deltagare skickar en riktig förfrågan direkt, en anonym besökare
// skickas till /register istället för att träffa ett 401 från API:t.

export interface CourseCatalogItem {
  id: string;
  title: string;
  description: string;
  category: string;
  language: string;
  locationType: "ONLINE" | "PHYSICAL";
  locationCity: string | null;
  maxParticipants: number | null;
  enrolledCount: number;
  priceInfo: string | null;
  coverPhotoUrl: string | null;
  instructorName: string;
}

export function DiscoverDeck({
  initialCourses,
  isLoggedIn,
}: {
  initialCourses: CourseCatalogItem[];
  isLoggedIn: boolean;
}) {
  const t = useTranslations("Discover");
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  async function join(courseId: string) {
    setJoiningId(courseId);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? t("joinError"));
      }
      setJoinedIds((prev) => new Set(prev).add(courseId));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("joinError"));
    } finally {
      setJoiningId(null);
    }
  }

  if (initialCourses.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <p className="text-ivory-muted">{t("empty")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 px-0 sm:px-4">
      {error && <p className="col-span-full text-sm text-wine">{error}</p>}
      {initialCourses.map((course) => {
        const full =
          course.maxParticipants !== null && course.enrolledCount >= course.maxParticipants;
        const joined = joinedIds.has(course.id);
        return (
          <div key={course.id} className="border border-border rounded-sm bg-surface overflow-hidden flex flex-col">
            <div className="w-full aspect-video bg-surface-raised flex items-center justify-center">
              {course.coverPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- external Blob URLs
                <img src={course.coverPhotoUrl} alt={course.title} className="w-full h-full object-cover" />
              ) : (
                <span className="font-display italic text-3xl text-gold">{course.title.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="p-4 flex flex-col gap-2 flex-1">
              <p className="text-xs text-gold">{course.category}</p>
              <h3 className="text-ivory text-lg">{course.title}</h3>
              <p className="text-sm text-ivory-muted line-clamp-3">{course.description}</p>
              <p className="text-xs text-ivory-muted">
                {course.locationType === "ONLINE" ? t("online") : course.locationCity ?? t("physical")}
                {" · "}
                {course.instructorName}
              </p>
              <p className="text-xs text-gold">🌐 {t("language", { language: course.language })}</p>
              {course.priceInfo && <p className="text-xs text-ivory-muted">{course.priceInfo}</p>}
              <p className="text-xs text-ivory-muted">
                {course.maxParticipants
                  ? t("spotsLeft", { count: Math.max(course.maxParticipants - course.enrolledCount, 0) })
                  : t("spotsUnlimited")}
              </p>
              <div className="mt-auto pt-2 flex items-center gap-3">
                {/* ÄNDRAD 2026-12-23 - länkar nu till den publika infosidan
                    (/courses/[id]) istället för det låsta kursrummet
                    (/matches/[id]), som en spekulant inte längre kommer
                    åt innan de är godkänd deltagare. */}
                <Link href={`/courses/${course.id}`} className="text-sm text-gold hover:text-gold-bright">
                  {t("viewCourse")} →
                </Link>
                {!isLoggedIn ? (
                  <Link
                    href="/register"
                    className="ml-auto text-sm border border-gold rounded-sm px-3 py-1 text-gold hover:bg-gold hover:text-ink"
                  >
                    {t("join")}
                  </Link>
                ) : !joined ? (
                  <button
                    type="button"
                    disabled={full || joiningId === course.id}
                    onClick={() => join(course.id)}
                    className="ml-auto text-sm border border-gold rounded-sm px-3 py-1 text-gold hover:bg-gold hover:text-ink disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {full ? t("full") : joiningId === course.id ? t("joining") : t("join")}
                  </button>
                ) : (
                  <span className="ml-auto text-sm text-gold">{t("joined")}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
