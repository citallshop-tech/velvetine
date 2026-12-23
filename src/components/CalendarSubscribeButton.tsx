"use client";

import { useState } from "react";

// NY 2026-12-23 (på Christoffers begäran: "länka den till telefon
// kalendern hade även det varit guldvärt") - hämtar personens egna
// webcal-länk och gör den enkel att lägga till: webcal:// öppnas direkt
// av telefonens kalender-app (iPhone/Android), annars kan länken
// kopieras och klistras in manuellt i Google Kalender/Outlook.
export function CalendarSubscribeButton() {
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<{ httpsUrl: string; webcalUrl: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleOpen() {
    setOpen(true);
    if (links) return;
    setLoading(true);
    try {
      const res = await fetch("/api/calendar/token");
      if (res.ok) setLinks(await res.json());
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!links) return;
    await navigator.clipboard.writeText(links.httpsUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      {!open && (
        <button
          onClick={handleOpen}
          className="w-full text-center py-2 rounded-sm text-ivory-muted hover:text-gold transition-colors text-xs"
        >
          📅 Koppla till min telefonkalender
        </button>
      )}
      {open && (
        <div className="border border-border rounded-sm bg-surface p-4 flex flex-col gap-2">
          <p className="text-sm text-ivory">Håll din telefonkalender uppdaterad</p>
          <p className="text-xs text-ivory-muted">
            Lägg till länken nedan som en kalenderprenumeration så fylls dina kommande kurstillfällen
            på automatiskt - du behöver aldrig exportera igen.
          </p>
          {loading && <p className="text-xs text-ivory-muted">Hämtar länk...</p>}
          {links && (
            <>
              <a
                href={links.webcalUrl}
                className="block w-full text-center py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright transition-colors text-sm"
              >
                Öppna i telefonens kalender-app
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
                  {copied ? "Kopierad!" : "Kopiera"}
                </button>
              </div>
              <p className="text-xs text-ivory-muted">
                Google Kalender/Outlook: klistra in länken under &quot;Lägg till kalender via URL&quot;.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
