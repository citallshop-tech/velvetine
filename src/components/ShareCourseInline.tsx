"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// NY 2026-12-04 (på Christoffers rättelse: delningsknappen ska finnas där
// KURSLEDAREN själv jobbar, inte bara på den publika kurssidan - poängen
// är att hen ska kunna locka kunder direkt från sin egen "Mina kurser"-
// lista utan att behöva öppna kursen först). Samma logik som
// ShareCourseButton.tsx (mobil: enhetens delningsmeny, dator: kopiera
// länk) men tar emot url som färdig text eftersom den sitter i en lista
// med flera kurser - inte på själva kurssidan där window.location redan
// är rätt.
export function ShareCourseInline({
  title,
  locale,
  courseId,
}: {
  title: string;
  locale: string;
  courseId: string;
}) {
  const t = useTranslations("Course");
  const [copied, setCopied] = useState(false);

  async function handleShare(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    // ÄNDRAD 2026-12-23 - pekade tidigare på det låsta kursrummet
    // (/matches/..), som en utomstående inte kommer åt sedan den sidan
    // stängdes helt. Delar nu den publika infosidan istället.
    const url = `${window.location.origin}/${locale}/courses/${courseId}`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Avbrutet eller stöds inte just nu - faller tillbaka på kopiering.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Inget urklipp tillgängligt - inget mer vi kan göra här.
    }
  }

  return (
    <button
      onClick={handleShare}
      className="shrink-0 text-xs text-gold hover:text-gold-bright whitespace-nowrap"
    >
      {copied ? t("shareCopied") : t("shareButton")}
    </button>
  );
}
