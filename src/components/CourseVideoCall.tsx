"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// OMSKRIVEN 2026-12-04 (på Christoffers begäran) - bytte bort inbäddad
// Jitsi (både den provade gratis-demon och en tänkt självhostad
// variant) mot en enkel EXTERN videosamtalslänk som kursledaren själv
// äger (eget Zoom-/Teams-/Google Meet-konto osv). Anledning: med
// inbäddad Jitsi hade kostnaden och underhållet av videosamtalen
// landat på Christoffer/plattformen och skalat med antal
// kursledare/deltagare (en betald Jitsi-tjänst) eller med samtidig
// belastning (självhostat) - det höll inte ihop ekonomiskt mot vad en
// kurs kostar att gå. Med en extern länk står varje kursledare för sitt
// EGET videoverktyg och sin egen eventuella kostnad; plattformen äger
// ingen videoinfrastruktur alls. Se Course.videoCallUrl i
// schema.prisma.
//
// TILLAGD 2026-12-04 (på Christoffers begäran, under egen testning som
// kursledare på en kurs skapad INNAN det här fältet fanns: "varför har
// den inte något sätt att komma till zoom") - kursledaren kan sätta/
// ändra sin egen länk direkt härifrån (PATCH mot
// /api/courses/[courseId]), inte bara vid kursens skapande i
// CreateCourseForm.tsx.
//
// Konsekvens för närvarologgen: vi kan INTE längre automatiskt
// upptäcka när någon lämnar det externa samtalet (det är en helt annan
// flik/app, inte något vi styr) - "lämnade" loggas därför manuellt via
// en egen knapp, istället för Jitsis readyToClose-händelse som
// användes i den tidigare inbäddade lösningen.
export function CourseVideoCall({
  courseId,
  videoCallUrl,
  isInstructor,
}: {
  courseId: string;
  videoCallUrl: string | null;
  isInstructor: boolean;
}) {
  const t = useTranslations("Course");
  const [joined, setJoined] = useState(false);
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  const [currentUrl, setCurrentUrl] = useState(videoCallUrl);
  const [editing, setEditing] = useState(false);
  const [urlInput, setUrlInput] = useState(videoCallUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleJoin() {
    if (!currentUrl) return;
    window.open(currentUrl, "_blank", "noopener,noreferrer");
    setJoined(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/attendance`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setAttendanceId(data.attendanceId ?? null);
      }
    } catch {
      // Misslyckas tyst - själva samtalet fungerar även utan loggrad.
    }
  }

  async function handleLeave() {
    setJoined(false);
    const id = attendanceId;
    setAttendanceId(null);
    if (!id) return;
    try {
      await fetch(`/api/courses/${courseId}/attendance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendanceId: id }),
        keepalive: true,
      });
    } catch {
      // Inte kritiskt om detta enstaka PATCH-anrop missar.
    }
  }

  function startEditing() {
    setUrlInput(currentUrl ?? "");
    setSaveError(null);
    setEditing(true);
  }

  async function handleSaveUrl() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoCallUrl: urlInput }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setCurrentUrl(data?.videoCallUrl ?? null);
        setEditing(false);
      } else {
        setSaveError(data?.error ?? t("videoCallUrlSaveFailed"));
      }
    } catch {
      setSaveError(t("videoCallUrlSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-4 py-3 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold text-sm";

  // Inget länk sparad än, ELLER kursledaren klickade "Ändra länk" -
  // visa redigeringsfältet (bara för kursledaren; deltagare ser bara
  // ett infomeddelande när ingen länk finns).
  if (!currentUrl || editing) {
    if (!isInstructor) {
      return (
        <div className="max-w-md mx-auto w-full px-4 pb-4">
          <p className="text-xs text-ivory-muted border border-border rounded-sm p-3">
            {t("noVideoCallUrl")}
          </p>
        </div>
      );
    }
    return (
      <div className="max-w-md mx-auto w-full px-4 pb-4">
        <div className="border border-border rounded-sm p-3 flex flex-col gap-2">
          <label className="text-xs text-ivory-muted">{t("videoCallUrlLabelShort")}</label>
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t("videoCallUrlFieldPlaceholder")}
            className={inputClass}
          />
          {saveError && <p className="text-xs text-ivory-muted">{saveError}</p>}
          <div className="flex gap-2">
            <button
              onClick={handleSaveUrl}
              disabled={saving}
              className="flex-1 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
            >
              {t("videoCallUrlSaveButton")}
            </button>
            {currentUrl && (
              <button
                onClick={() => setEditing(false)}
                className="flex-1 py-2 rounded-sm border border-border text-ivory-muted hover:border-gold transition-colors text-sm"
              >
                {t("cancelEdit")}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      {!joined ? (
        <>
          <button
            onClick={handleJoin}
            className="w-full py-3 rounded-sm border border-gold text-gold hover:bg-gold/10 transition-colors text-sm"
          >
            🎥 {t("startVideoCall")}
          </button>
          {isInstructor && (
            <button
              onClick={startEditing}
              className="mt-1 text-xs text-ivory-muted hover:text-gold"
            >
              {t("editVideoCallUrlButton")}
            </button>
          )}
        </>
      ) : (
        <button
          onClick={handleLeave}
          className="w-full py-3 rounded-sm border border-border text-ivory-muted hover:border-gold transition-colors text-sm"
        >
          {t("closeVideoCall")}
        </button>
      )}
    </div>
  );
}
