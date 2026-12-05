"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface MaterialRow {
  id: string;
  title: string;
  url: string;
  createdAt: string;
}

// NY 2026-12-04 (på Christoffers uttryckliga begäran: ska vara klart FÖRE
// lansering) - kursledaren delar material (länkar - t.ex. en PDF, en
// inspelning, ett Google Drive-dokument) med sina deltagare. Samma
// princip som Course.videoCallUrl: Velvetine lagrar inga filer, bara en
// länk kursledaren själv äger/hostar.
export function CourseMaterials({
  courseId,
  isInstructor,
}: {
  courseId: string;
  isInstructor: boolean;
}) {
  const t = useTranslations("Course");
  const [materials, setMaterials] = useState<MaterialRow[] | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/courses/${courseId}/materials`);
    if (res.ok) {
      const data = await res.json();
      setMaterials(data.materials);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  async function handleAdd() {
    if (!title || !url) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, url }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setTitle("");
        setUrl("");
        await load();
      } else {
        setError(data?.error ?? t("materialSaveFailed"));
      }
    } catch {
      setError(t("materialSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(materialId: string) {
    await fetch(`/api/courses/${courseId}/materials/${materialId}`, { method: "DELETE" });
    await load();
  }

  if (materials === null) return null;
  if (!isInstructor && materials.length === 0) return null;

  const inputClass =
    "w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory placeholder:text-ivory-muted/50 text-sm focus:outline-none focus:border-gold";

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="border border-border rounded-sm p-3">
        <p className="text-xs text-ivory-muted mb-2">{t("materialsTitle")}</p>
        {materials.length === 0 ? (
          <p className="text-xs text-ivory-muted">{t("noMaterials")}</p>
        ) : (
          <ul className="flex flex-col gap-1 mb-2">
            {materials.map((m) => (
              <li key={m.id} className="flex items-center justify-between text-sm">
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gold hover:text-gold-bright truncate"
                >
                  {m.title}
                </a>
                {isInstructor && (
                  <button
                    onClick={() => handleDelete(m.id)}
                    className="text-xs text-ivory-muted hover:text-gold shrink-0 ml-2"
                  >
                    {t("removeMaterial")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {isInstructor && (
          <div className="flex flex-col gap-2 mt-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("materialTitlePlaceholder")}
              className={inputClass}
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t("materialUrlPlaceholder")}
              className={inputClass}
            />
            <button
              onClick={handleAdd}
              disabled={saving || !title || !url}
              className="py-2 rounded-sm bg-wine text-ivory hover:bg-wine-bright disabled:opacity-50 transition-colors text-sm"
            >
              {t("addMaterial")}
            </button>
          </div>
        )}
        {error && <p className="text-xs text-ivory-muted mt-1">{error}</p>}
      </div>
    </div>
  );
}
