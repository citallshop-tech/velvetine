"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

// NY 2026-12-03 (se claude/velvetine-status.md) - gratis, kontofritt
// gruppvideosamtal via Jitsi Meet (meet.jit.si), ett rum per kurs
// (jitsiRoomSlug). Vi bäddar in Jitsis RIKTIGA gränssnitt (inte en egen
// hoptryckt vy) via deras officiella embed-URL, vilket automatiskt ger
// den som startar samtalet moderatorrättigheter - bl.a. att tysta ned
// enskilda deltagare - helt utan egen kod. Laddas bara när användaren
// klickar "Starta videosamtal", inte direkt vid sidladdning (tungt
// iframe, och onödigt om ingen ska ringa just nu).
//
// TILLAGD 2026-12-03 (på Christoffers begäran) - närvarologg: när
// samtalet startar POST:ar vi till attendance-endpointen (sparar
// joinedAt) och sparar den returnerade attendanceId:n; när samtalet
// avslutas (knapptryck ELLER att komponenten avmonteras, t.ex. man
// navigerar bort) PATCH:ar vi samma id med leftAt. Loggen syns bara
// live inne i Jitsi annars - det här gör den sökbar i efterhand.
export function CourseVideoCall({
  courseId,
  jitsiRoomSlug,
  displayName,
}: {
  courseId: string;
  jitsiRoomSlug: string;
  displayName: string;
}) {
  const t = useTranslations("Course");
  const [started, setStarted] = useState(false);
  const attendanceIdRef = useRef<string | null>(null);

  async function endAttendance() {
    const attendanceId = attendanceIdRef.current;
    attendanceIdRef.current = null;
    if (!attendanceId) return;
    try {
      await fetch(`/api/courses/${courseId}/attendance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendanceId }),
        keepalive: true,
      });
    } catch {
      // Näten eller sidan kan redan vara på väg bort - inte kritiskt om
      // detta enstaka PATCH-anrop missar.
    }
  }

  // Om användaren navigerar bort eller stänger fliken medan samtalet
  // pågår, registrera leftAt ändå (keepalive ovan gör att anropet hinner
  // iväg även om sidan stängs).
  useEffect(() => {
    return () => {
      void endAttendance();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleStart() {
    setStarted(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/attendance`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        attendanceIdRef.current = data.attendanceId ?? null;
      }
    } catch {
      // Misslyckas tyst - själva samtalet fungerar även utan loggrad.
    }
  }

  async function handleClose() {
    setStarted(false);
    await endAttendance();
  }

  if (!started) {
    return (
      <div className="max-w-md mx-auto w-full px-4 pb-4">
        <button
          onClick={handleStart}
          className="w-full py-3 rounded-sm border border-gold text-gold hover:bg-gold/10 transition-colors text-sm"
        >
          🎥 {t("startVideoCall")}
        </button>
      </div>
    );
  }

  const src = `https://meet.jit.si/velvetine-${jitsiRoomSlug}#userInfo.displayName="${encodeURIComponent(
    displayName
  )}"`;

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="relative w-full aspect-[4/3] rounded-sm overflow-hidden border border-border bg-black">
        <iframe
          src={src}
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          className="absolute inset-0 w-full h-full"
        />
      </div>
      <button
        onClick={handleClose}
        className="mt-2 text-xs text-ivory-muted hover:text-gold"
      >
        {t("closeVideoCall")}
      </button>
    </div>
  );
}
