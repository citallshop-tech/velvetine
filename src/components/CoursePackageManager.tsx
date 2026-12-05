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
            </div>
          ))
        )}
      </div>
    </div>
  );
}
