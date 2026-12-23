"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

// NY 2026-12-04 (på Christoffers fråga: kan kursledare dela kursinfo på
// sociala medier?) - en delningsknapp på kursdetaljsidan. Sidan är redan
// publik (se matches/[matchId]/page.tsx, läge 6 "anonym besökare"), så
// allt som behövdes var ett enkelt sätt att FÅ TAG I länken:
//   - på mobil: öppnar enhetens egen delningsmeny (navigator.share) -
//     där ligger redan Instagram/Snapchat/SMS/osv.
//   - på dator (ingen navigator.share): kopierar länken till urklipp,
//     plus genvägar direkt till Facebook och X.
// Se även generateMetadata i matches/[matchId]/page.tsx som gör att
// länken får en snygg förhandsvisning (titel/beskrivning/bild) när den
// klistras in någon annanstans.
// ÄNDRAD 2026-12-23 - tar nu emot en valfri `url`-prop. Behövs sedan
// kursrummet (matches/[matchId]) låstes helt: knappen fick annars tag i
// den låsta rumslänken via window.location.href, som ingen utomstående
// kan öppna. Kursledaren vill dela den PUBLIKA infosidan
// (/courses/[id]) istället, så den sidan skickar in den länken
// explicit. Utan prop beter sig knappen som förut (delar sidans egen URL).
export function ShareCourseButton({ title, url: urlProp }: { title: string; url?: string }) {
  const t = useTranslations("Course");
  const [url, setUrl] = useState(urlProp ?? "");
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (urlProp) {
      // En path (t.ex. "/courses/abc123") görs om till en absolut länk;
      // redan absolut (http...) används som den är.
      setUrl(urlProp.startsWith("http") ? urlProp : `${window.location.origin}${urlProp}`);
    } else {
      setUrl(window.location.href);
    }
    setCanNativeShare(typeof navigator.share === "function");
  }, [urlProp]);

  async function handleShare() {
    if (canNativeShare) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Användaren avbröt delningen eller den stöds inte här just nu -
        // faller tillbaka på kopiering nedan istället för att visa fel.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Inget urklipp tillgängligt (t.ex. mycket gammal webbläsare) -
      // länkarna till Facebook/X nedan fungerar ändå.
    }
  }

  if (!url) return null;

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const xHref = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;

  return (
    <div className="flex items-center gap-4 mt-2">
      <button
        onClick={handleShare}
        className="text-xs text-gold hover:text-gold-bright"
      >
        {copied ? t("shareCopied") : t("shareButton")}
      </button>
      {!canNativeShare && (
        <>
          <a
            href={facebookHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ivory-muted hover:text-gold"
          >
            Facebook
          </a>
          <a
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ivory-muted hover:text-gold"
          >
            X
          </a>
        </>
      )}
    </div>
  );
}
