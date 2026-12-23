"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";

interface SessionOption {
  id: string;
  startAt: string;
  spotsLeft: number | null;
}

// NY 2026-12-23 (på Christoffers begäran) - kundens väg in efter att ha
// betalat och fått en kod av kursledaren. Skriver in koden här, och
// hamnar - om koden stämmer - direkt i kursrummet som godkänd
// deltagare, utan att behöva vänta på manuellt godkännande.
// ÄNDRAD 2026-12-23: om kursen har FLERA bokningsbara datum visas en
// väljare så kunden själv anger vilket datum koden ska gälla för -
// EN kod per kurs räcker fortfarande, kursledaren behöver inte skicka
// ut en ny kod per datum.
export function RedeemCodeForm({
  courseId,
  courseRoomHref,
  loggedIn,
}: {
  courseId: string;
  courseRoomHref: string;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionOption[] | null>(null);
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    if (!loggedIn) return;
    fetch(`/api/courses/${courseId}/sessions`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.sessions) setSessions(data.sessions);
      })
      .catch(() => {});
  }, [courseId, loggedIn]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    if (sessions && sessions.length > 1 && !sessionId) {
      setError("Välj vilket datum du vill gå med på.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/courses/${courseId}/redeem-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: value.trim(), sessionId: sessionId || undefined }),
    });
    setBusy(false);
    if (res.ok) {
      router.push(courseRoomHref);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Kunde inte lösa in koden.");
    }
  }

  if (!loggedIn) return null;

  return (
    <form onSubmit={submit} className="border border-gold/30 rounded-sm bg-surface p-4 flex flex-col gap-2">
      <p className="text-sm text-ivory">Har du en kurskod?</p>
      <p className="text-xs text-ivory-muted mb-1">
        Du får koden av kursledaren efter att du betalat. Mata in den här för att
        komma in i kursrummet direkt.
      </p>
      {sessions && sessions.length > 1 && (
        <select
          value={sessionId}
          onChange={(e) => setSessionId(e.target.value)}
          className="px-3 py-2 rounded-sm bg-surface-raised border border-border text-ivory text-sm"
        >
          <option value="">Välj datum...</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id} disabled={s.spotsLeft === 0}>
              {new Date(s.startAt).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })}
              {s.spotsLeft != null ? ` (${s.spotsLeft} platser kvar)` : ""}
            </option>
          ))}
        </select>
      )}
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          placeholder="T.ex. 7K4RXQ"
          maxLength={12}
          className="flex-1 min-w-0 px-3 py-2 rounded-sm bg-surface-raised border border-border text-ivory text-sm font-mono tracking-widest placeholder:tracking-normal placeholder:font-sans"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 text-sm shrink-0"
        >
          {busy ? "..." : "Gå in"}
        </button>
      </div>
      {error && <p className="text-xs text-wine">{error}</p>}
    </form>
  );
}
