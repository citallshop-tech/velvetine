"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// NY 2026-12-03 (se claude/velvetine-status.md) - gratis, kontofritt
// gruppvideosamtal via Jitsi Meet (meet.jit.si), ett rum per kurs
// (jitsiRoomSlug). Vi bäddar in Jitsis RIKTIGA gränssnitt (inte en egen
// hoptryckt vy) via deras officiella embed-URL, vilket automatiskt ger
// den som startar samtalet moderatorrättigheter - bl.a. att tysta ned
// enskilda deltagare - helt utan egen kod. Laddas bara när användaren
// klickar "Starta videosamtal", inte direkt vid sidladdning (tungt
// iframe, och onödigt om ingen ska ringa just nu).
export function CourseVideoCall({
  jitsiRoomSlug,
  displayName,
}: {
  jitsiRoomSlug: string;
  displayName: string;
}) {
  const t = useTranslations("Course");
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <div className="max-w-md mx-auto w-full px-4 pb-4">
        <button
          onClick={() => setStarted(true)}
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
        onClick={() => setStarted(false)}
        className="mt-2 text-xs text-ivory-muted hover:text-gold"
      >
        {t("closeVideoCall")}
      </button>
    </div>
  );
}
