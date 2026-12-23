"use client";

import { useState } from "react";

interface Pkg {
  id: string;
  title: string;
  description: string;
  priceInfo: string;
  active: boolean;
  courseIds: string[];
}

interface MyCourse {
  id: string;
  title: string;
}

// NY 2026-12-23 (på Christoffers begäran) - skapa paket, kryssa i vilka
// av sina egna kurser som ingår, och hantera paketets egen kod (samma
// generera/byt-mönster som CourseJoinCodeManager, fast för paket).
export function PackageManager({
  initialPackages,
  myCourses,
}: {
  initialPackages: Pkg[];
  myCourses: MyCourse[];
}) {
  const [packages, setPackages] = useState<Pkg[]>(initialPackages);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceInfo, setPriceInfo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createPackage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, priceInfo }),
    });
    setBusy(false);
    if (res.ok) {
      const data = await res.json();
      setPackages((prev) => [{ ...data.package, courseIds: [] }, ...prev]);
      setTitle("");
      setDescription("");
      setPriceInfo("");
      setShowCreate(false);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Kunde inte skapa paketet.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {packages.map((pkg) => (
        <PackageRow
          key={pkg.id}
          pkg={pkg}
          myCourses={myCourses}
          onCoursesChange={(courseIds) =>
            setPackages((prev) => prev.map((p) => (p.id === pkg.id ? { ...p, courseIds } : p)))
          }
        />
      ))}

      {packages.length === 0 && (
        <p className="text-sm text-ivory-muted text-center py-4">
          Inga paket skapade än.
        </p>
      )}

      {showCreate ? (
        <form onSubmit={createPackage} className="border border-gold/40 rounded-sm bg-surface-raised p-4 flex flex-col gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titel, t.ex. Matlagning helår"
            required
            className="px-3 py-2 rounded-sm bg-surface border border-border text-ivory text-sm"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Beskrivning (valfritt, visas för kunder)"
            rows={2}
            className="px-3 py-2 rounded-sm bg-surface border border-border text-ivory text-sm"
          />
          <input
            value={priceInfo}
            onChange={(e) => setPriceInfo(e.target.value)}
            placeholder='Pris, t.ex. "1200 kr för alla tre"'
            required
            className="px-3 py-2 rounded-sm bg-surface border border-border text-ivory text-sm"
          />
          {error && <p className="text-xs text-wine">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 text-sm"
            >
              {busy ? "Skapar..." : "Skapa paket"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3 py-2 rounded-sm border border-border text-ivory-muted hover:border-gold text-sm"
            >
              Avbryt
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowCreate(true)}
          className="py-3 rounded-sm border border-gold text-gold hover:bg-gold/10 text-sm"
        >
          Skapa nytt paket
        </button>
      )}
    </div>
  );
}

function PackageRow({
  pkg,
  myCourses,
  onCoursesChange,
}: {
  pkg: Pkg;
  myCourses: MyCourse[];
  onCoursesChange: (courseIds: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(pkg.courseIds);
  const [savingCourses, setSavingCourses] = useState(false);
  const [code, setCode] = useState<string | null | undefined>(undefined);
  const [busyCode, setBusyCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadCode() {
    const res = await fetch(`/api/packages/${pkg.id}/join-code`);
    if (res.ok) {
      const data = await res.json();
      setCode(data.joinCode);
    }
  }

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && code === undefined) await loadCode();
  }

  function toggleCourse(courseId: string) {
    setSelected((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  }

  async function saveCourses() {
    setSavingCourses(true);
    setError(null);
    const res = await fetch(`/api/packages/${pkg.id}/courses`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseIds: selected }),
    });
    setSavingCourses(false);
    if (res.ok) {
      const data = await res.json();
      onCoursesChange(data.courseIds);
    } else {
      setError("Kunde inte spara vilka kurser som ingår.");
    }
  }

  async function createCode() {
    setBusyCode(true);
    setError(null);
    const res = await fetch(`/api/packages/${pkg.id}/join-code`, { method: "POST" });
    setBusyCode(false);
    if (res.ok) {
      const data = await res.json();
      setCode(data.joinCode);
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Kunde inte skapa kod.");
    }
  }

  return (
    <div className="border border-border rounded-sm bg-surface p-4">
      <button onClick={toggleOpen} className="w-full text-left">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-ivory text-sm">{pkg.title}</p>
          <span className="text-gold text-sm">{pkg.priceInfo}</span>
        </div>
        <p className="text-xs text-ivory-muted mt-1">
          {pkg.courseIds.length === 0
            ? "Inga kurser kopplade än"
            : `${pkg.courseIds.length} kurs(er) kopplade`}
        </p>
      </button>

      {open && (
        <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
          <p className="text-xs text-gold">Vilka av dina kurser ska ingå?</p>
          <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
            {myCourses.length === 0 && (
              <p className="text-xs text-ivory-muted">Du har inga kurser skapade än.</p>
            )}
            {myCourses.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm text-ivory">
                <input
                  type="checkbox"
                  checked={selected.includes(c.id)}
                  onChange={() => toggleCourse(c.id)}
                />
                <span className="truncate">{c.title}</span>
              </label>
            ))}
          </div>
          <button
            onClick={saveCourses}
            disabled={savingCourses}
            className="py-2 rounded-sm border border-gold text-gold hover:bg-gold/10 disabled:opacity-50 text-sm"
          >
            {savingCourses ? "Sparar..." : "Spara kurser i paketet"}
          </button>

          <div className="border-t border-border pt-3">
            <p className="text-xs text-gold mb-2">Paketkod</p>
            {code ? (
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xl tracking-widest text-ivory font-mono">{code}</span>
              </div>
            ) : (
              <p className="text-xs text-ivory-muted mb-2">
                Ingen kod skapad än. Lägg till minst en kurs ovan först.
              </p>
            )}
            {error && <p className="text-xs text-wine mb-2">{error}</p>}
            <button
              onClick={createCode}
              disabled={busyCode}
              className="w-full py-2 text-xs rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50"
            >
              {busyCode ? "Skapar..." : code ? "Skapa ny kod" : "Skapa kod"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
