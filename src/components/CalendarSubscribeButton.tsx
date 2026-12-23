"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// NY 2026-12-23 (på Christoffers begäran: "länka den till telefon
// kalendern hade även det varit guldvärt") - hämtar personens egna
// webcal-länk och gör den enkel att lägga till: webcal:// öppnas direkt
// av telefonens kalender-app (iPhone/Android), annars kan länken
// kopieras och klistras in manuellt i Google Kalender/Outlook.
//
// OMSKRIVEN 2026-12-23 (på Christoffers begäran: "sen hur kopplar man
// kaländern till ens telefons kaländer samt måste det också stå
// tydligt att man kan göra det och hur") - tidigare var detta bara en
// liten diskret textlänk som lätt missades. Nu är en kort förklaring
// ALLTID synlig (precis som kalenderns egen instruktionsruta), inte
// gömd bakom ett klick - man ser direkt att funktionen finns och vad
// den gör, även innan man trycker "Visa hur". Även flyttad/synlig
// direkt på dashboard, inte bara under "Mina kurser".
export function CalendarSubscribeButton() {
  const t = useTranslations("Calendar");
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<{ httpsUrl: string; webcalUrl: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next && !links) {
      setLoading(true);
      try {
        const res = await fetch("/api/calendar/token");
        if (res.ok) setLinks(await res.json());
      } finally {
        setLoading(false);
      }
    }
  }

  async function copy() {
    if (!links) return;
    await navigator.clipboard.writeText(links.httpsUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="border border-gold/30 rounded-sm bg-surface-raised p-3 text-xs text-ivory-muted flex flex-col gap-1.5">
      <p className="text-gold">{t("syncTitle")}</p>
      <p>{t("syncAlwaysHint")}</p>
      <button onClick={handleToggle} className="self-start text-gold hover:text-gold-bright underline underline-offset-2">
        {open ? t("close") : t("syncOpenToggle")}
      </button>

      {open && (
        <div className="border border-border rounded-sm bg-surface p-3 flex flex-col gap-2 mt-1">
          <p className="text-sm text-ivory">{t("syncExplainTitle")}</p>
          <p className="text-xs text-ivory-muted">{t("syncExplainBody")}</p>
          {loading && <p className="text-xs text-ivory-muted">{t("syncFetchingLink")}</p>}
          {links && (
            <>
              <a
                href={links.webcalUrl}
                className="block w-full text-center py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright transition-colors text-sm"
              >
                {t("syncOpenInPhoneApp")}
              </a>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={links.httpsUrl}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-sm bg-surface-raised border border-border text-ivory-muted text-xs truncate"
                  onFocus={(e) => e.currentTarget.select()}
                />
                <button
                  onClick={copy}
                  className="px-3 py-1.5 rounded-sm border border-border text-ivory-muted hover:text-gold text-xs shrink-0"
                >
                  {copied ? t("syncCopiedLabel") : t("syncCopyButton")}
                </button>
              </div>
              <p className="text-xs text-ivory-muted">{t("syncGoogleOutlookHint")}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
