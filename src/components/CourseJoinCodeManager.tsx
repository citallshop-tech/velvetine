"use client";

import { useState, useEffect, useCallback } from "react";

// NY 2026-12-23 (på Christoffers begäran) - kursledarens egen panel för
// kurskoden: visar nuvarande kod stort och tydligt (lätt att kopiera in
// i ett mail/sms/Swish-meddelande), knapp för att skapa en ny kod (den
// gamla slutar då fungera omedelbart - redan godkända deltagare
// påverkas INTE, eftersom deras plats redan är registrerad oberoende
// av koden). Visas bara för kursledaren, se CourseDetailClient.tsx.
export function CourseJoinCodeManager({ courseId }: { courseId: string }) {
  const [code, setCode] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/courses/${courseId}/join-code`);
    if (res.ok) {
      const data = await res.json();
      setCode(data.joinCode);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  async function createCode() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/courses/${courseId}/join-code`, { method: "POST" });
    setBusy(false);
    if (res.ok) {
      const data = await res.json();
      setCode(data.joinCode);
      setCopied(false);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Kunde inte skapa kod.");
    }
  }

  function copy() {
    if (!code) return;
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (code === undefined) return null;

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="border border-gold/40 rounded-sm bg-surface-raised p-3">
        <p className="text-sm text-gold mb-2">Kurskod</p>
        {code ? (
          <>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-2xl tracking-widest text-ivory font-mono">{code}</span>
              <button
                onClick={copy}
                className="px-2.5 py-1 text-xs rounded-sm border border-border text-ivory-muted hover:border-gold shrink-0"
              >
                {copied ? "Kopierad!" : "Kopiera"}
              </button>
            </div>
            <p className="text-xs text-ivory-muted mb-2">
              Skicka den här koden till en kund EFTER att du fått betalt. De matar in
              den på kursens publika sida och kommer in direkt - du behöver inte
              godkänna dem manuellt.
            </p>
          </>
        ) : (
          <p className="text-xs text-ivory-muted mb-2">
            Ingen kod skapad än. Utan kod kan kunder bara komma in via &quot;Begär att
            gå med&quot;, som du då måste godkänna själv för varje person.
          </p>
        )}
        {error && <p className="text-xs text-wine mb-2">{error}</p>}
        <button
          onClick={createCode}
          disabled={busy}
          className="w-full py-2 text-xs rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50"
        >
          {busy ? "Skapar..." : code ? "Skapa ny kod (den gamla slutar fungera)" : "Skapa kod"}
        </button>
      </div>
    </div>
  );
}
