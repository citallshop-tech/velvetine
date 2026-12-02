"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

// Formulär för massutskick till alla aktiva medlemmar (/admin/broadcast).
// Skickar mejl + push via /api/admin/broadcast, se src/lib/broadcast.ts.
export function BroadcastForm() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!subject.trim() || !body.trim()) {
      setError("Ämne och meddelande måste fyllas i.");
      return;
    }

    const confirmed = window.confirm(
      "Detta skickar meddelandet till ALLA aktiva medlemmar på Velvetine (mejl + push-notis). Det går inte att ångra. Vill du fortsätta?"
    );
    if (!confirmed) return;

    setSending(true);
    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body, linkUrl: linkUrl.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Något gick fel, försök igen.");
        return;
      }
      setResult(`Skickat till ${data.recipientCount} medlemmar (${data.emailsSent} mejl gick igenom).`);
      setSubject("");
      setBody("");
      setLinkUrl("");
      router.refresh();
    } catch {
      setError("Något gick fel, försök igen.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-border rounded-sm bg-surface p-5 flex flex-col gap-4 max-w-lg"
    >
      <div>
        <label className="block text-sm text-ivory-muted mb-1" htmlFor="broadcast-subject">
          Ämne
        </label>
        <input
          id="broadcast-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={200}
          placeholder="T.ex. Uppdaterade användarvillkor"
          className="w-full bg-ink border border-border rounded-sm px-3 py-2 text-sm text-ivory"
        />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1" htmlFor="broadcast-body">
          Meddelande
        </label>
        <textarea
          id="broadcast-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={5000}
          rows={5}
          placeholder="Skriv meddelandet som ska gå ut till alla medlemmar..."
          className="w-full bg-ink border border-border rounded-sm px-3 py-2 text-sm text-ivory"
        />
      </div>
      <div>
        <label className="block text-sm text-ivory-muted mb-1" htmlFor="broadcast-link">
          Länk (valfritt)
        </label>
        <input
          id="broadcast-link"
          type="url"
          value={linkUrl}
          onChange={(e) => setLinkUrl(e.target.value)}
          placeholder="https://velvetine.app/villkor"
          className="w-full bg-ink border border-border rounded-sm px-3 py-2 text-sm text-ivory"
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {result && <p className="text-sm text-gold">{result}</p>}

      <button
        type="submit"
        disabled={sending}
        className="self-start px-4 py-2 rounded-sm text-sm border border-gold text-ivory hover:bg-surface-raised disabled:opacity-50"
      >
        {sending ? "Skickar..." : "Skicka till alla medlemmar"}
      </button>
    </form>
  );
}
