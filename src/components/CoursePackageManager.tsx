"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface PackageRow {
  id: string;
  title: string;
  description: string;
  priceInfo: string;
  active: boolean;
  createdAt: string;
}

interface MyCourse {
  id: string;
  title: string;
}

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - kursledaren hanterar sina egna "kurspaket"
// (marknadsföringserbjudanden, t.ex. "3 kurser för 500 kr") här. Kopplat
// till KURSLEDAREN, inte en enskild kurs - visas publikt på ALLA den
// kursledarens kurssidor (se matches/[matchId]/page.tsx) så länge
// active är true. Precis som all annan prissättning på Velvetine
// processar vi aldrig själva betalningen.
export function CoursePackageManager() {
  const t = useTranslations("Packages");
  const [packages, setPackages] = useState<PackageRow[] | null>(null);
  const [myCourses, setMyCourses] = useState<MyCourse[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceInfo, setPriceInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/packages");
    if (res.ok) {
      const data = await res.json();
      setPackages(data.packages);
    }
  }

  useEffect(() => {
    void load();
    // TILLAGD 2026-12-23 - kursledarens egna kurser, för att kunna
    // koppla vilka som ska ingå i ett paket (se PackageCourseSection).
    fetch("/api/courses/mine")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setMyCourses(data.courses);
      });
  }, []);

  async function handleCreate() {
    if (!title || !priceInfo) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, priceInfo }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setTitle("");
        setDescription("");
        setPriceInfo("");
        await load();
      } else {
        setError(data?.error ?? t("saveFailed"));
      }
    } catch {
      setError(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(pkg: PackageRow) {
    await fetch(`/api/packages/${pkg.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !pkg.active }),
    });
    await load();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/packages/${id}`, { method: "DELETE" });
    await load();
  }

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-4 py-3 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold text-sm";

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border rounded-sm p-4 bg-surface flex flex-col gap-3">
        <h2 className="text-ivory text-sm">{t("createTitle")}</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("titlePlaceholder")}
          className={inputClass}
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("descriptionPlaceholder")}
          rows={2}
          className={inputClass}
        />
        <input
          value={priceInfo}
          onChange={(e) => setPriceInfo(e.target.value)}
          placeholder={t("priceInfoPlaceholder")}
          className={inputClass}
        />
        {error && <p className="text-xs text-ivory-muted">{error}</p>}
        <button
          onClick={handleCreate}
          disabled={saving || !title || !priceInfo}
          className="py-3 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
        >
          {t("createButton")}
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {packages === null ? null : packages.length === 0 ? (
          <p className="text-sm text-ivory-muted">{t("noPackages")}</p>
        ) : (
          packages.map((pkg) => (
            <div key={pkg.id} className="border border-border rounded-sm p-4 bg-surface">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-ivory">{pkg.title}</h3>
                <span className="text-gold text-sm">{pkg.priceInfo}</span>
              </div>
              {pkg.description && (
                <p className="text-sm text-ivory-muted mt-1">{pkg.description}</p>
              )}
              <div className="flex gap-4 mt-3">
                <button
                  onClick={() => toggleActive(pkg)}
                  className="text-xs text-ivory-muted hover:text-gold"
                >
                  {pkg.active ? t("deactivate") : t("activate")}
                </button>
                <button
                  onClick={() => handleDelete(pkg.id)}
                  className="text-xs text-ivory-muted hover:text-gold"
                >
                  {t("delete")}
                </button>
                <span className="text-xs text-ivory-muted ml-auto">
                  {pkg.active ? t("statusActive") : t("statusInactive")}
                </span>
              </div>

              {/* TILLAGD 2026-12-23 (på Christoffers begäran) - vilka
                  kurser paketet ger tillgång till, och paketets egen
                  kod. T.ex. "Matlagning helår" kopplas till grupperna
                  för 1/12/20 jan, eller "Uppföljning" bara till kurs
                  2 och 3 - utan att det läcker till andra grupper. */}
              <PackageCourseSection packageId={pkg.id} myCourses={myCourses} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function PackageCourseSection({
  packageId,
  myCourses,
}: {
  packageId: string;
  myCourses: MyCourse[];
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [savingCourses, setSavingCourses] = useState(false);
  const [code, setCode] = useState<string | null | undefined>(undefined);
  const [busyCode, setBusyCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && selected === null) {
      const res = await fetch(`/api/packages/${packageId}/courses`);
      if (res.ok) {
        const data = await res.json();
        setSelected(data.courseIds);
      } else {
        setSelected([]);
      }
    }
    if (next && code === undefined) {
      const res = await fetch(`/api/packages/${packageId}/join-code`);
      if (res.ok) {
        const data = await res.json();
        setCode(data.joinCode);
      }
    }
  }

  function toggleCourse(courseId: string) {
    setSelected((prev) =>
      prev === null
        ? [courseId]
        : prev.includes(courseId)
          ? prev.filter((id) => id !== courseId)
          : [...prev, courseId]
    );
  }

  async function saveCourses() {
    setSavingCourses(true);
    setError(null);
    const res = await fetch(`/api/packages/${packageId}/courses`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseIds: selected ?? [] }),
    });
    setSavingCourses(false);
    if (res.ok) {
      const data = await res.json();
      setSelected(data.courseIds);
    } else {
      setError("Kunde inte spara vilka kurser som ingår.");
    }
  }

  async function createCode() {
    setBusyCode(true);
    setError(null);
    const res = await fetch(`/api/packages/${packageId}/join-code`, { method: "POST" });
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
    <div className="mt-3 border-t border-border pt-3">
      <button onClick={toggleOpen} className="text-xs text-gold hover:text-gold-bright">
        {open ? "Dölj kurser & kod" : "Kurser & kod för paketet"}
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-3">
          <p className="text-xs text-ivory-muted">Vilka av dina kurser ska ingå i paketet?</p>
          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
            {myCourses.length === 0 && (
              <p className="text-xs text-ivory-muted">Du har inga kurser skapade än.</p>
            )}
            {myCourses.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm text-ivory">
                <input
                  type="checkbox"
                  checked={selected?.includes(c.id) ?? false}
                  onChange={() => toggleCourse(c.id)}
                />
                <span className="truncate">{c.title}</span>
              </label>
            ))}
          </div>
          <button
            onClick={saveCourses}
            disabled={savingCourses || selected === null}
            className="py-2 rounded-sm border border-gold text-gold hover:bg-gold/10 disabled:opacity-50 text-xs"
          >
            {savingCourses ? "Sparar..." : "Spara kurser i paketet"}
          </button>

          <div className="border-t border-border pt-3">
            <p className="text-xs text-gold mb-2">Paketkod</p>
            {code ? (
              <span className="text-xl tracking-widest text-ivory font-mono block mb-2">{code}</span>
            ) : (
              <p className="text-xs text-ivory-muted mb-2">
                Ingen kod skapad än. Spara minst en kurs ovan först.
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
