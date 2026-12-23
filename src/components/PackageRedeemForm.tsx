"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";

// NY 2026-12-23 (på Christoffers begäran) - löser in en PAKETKOD (flera
// kurser på en gång). Ligger på "Mina kurser"-sidan, bredvid "Skapa
// kurs"-knappen, så en kund hittar den direkt efter inloggning.
export function PackageRedeemForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ packageTitle: string; count: number } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setBusy(true);
    setError(null);
    setResult(null);

    // Koden i sig talar om vilket paket det gäller - behöver inte en
    // paket-id i URL:en, men API:t ligger under /api/packages/[id]/...
    // så vi söker upp rätt paket via en liten hjälprutt istället.
    const res = await fetch("/api/packages/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: value.trim() }),
    });
    setBusy(false);
    if (res.ok) {
      const data = await res.json();
      const active = (data.results ?? []).filter((r: { status: string }) => r.status === "ACTIVE");
      setResult({ packageTitle: data.packageTitle, count: active.length });
      setValue("");
      router.refresh();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Kunde inte lösa in koden.");
    }
  }

  return (
    <form onSubmit={submit} className="border border-gold/30 rounded-sm bg-surface p-4 flex flex-col gap-2 mb-6">
      <p className="text-sm text-ivory">Har du en paketkod?</p>
      <p className="text-xs text-ivory-muted mb-1">
        En paketkod ger dig tillgång till flera kurser på en gång.
      </p>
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
          {busy ? "..." : "Lös in"}
        </button>
      </div>
      {error && <p className="text-xs text-wine">{error}</p>}
      {result && (
        <p className="text-xs text-gold">
          Klart! Du kom in i {result.count} kurs(er) från paketet &quot;{result.packageTitle}&quot;.
        </p>
      )}
    </form>
  );
}
