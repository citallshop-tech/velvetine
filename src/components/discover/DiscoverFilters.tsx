"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";

// OMSKRIVEN 2026-12-03 - filtrerar kurser (kategori/online-fysisk/stad)
// istället för personer (land/område). Samma GET-navigeringsmönster som
// tidigare: en vanlig länk-navigering, ingen egen fetch-logik.
export function DiscoverFilters({
  categories,
  activeCategory,
  activeLocationType,
  activeCity,
}: {
  categories: string[];
  activeCategory: string | null;
  activeLocationType: "ONLINE" | "PHYSICAL" | null;
  activeCity: string | null;
}) {
  const t = useTranslations("Discover");
  const router = useRouter();
  const pathname = usePathname();
  const [cityInput, setCityInput] = useState(activeCity ?? "");

  function goTo(next: {
    category?: string | null;
    locationType?: "ONLINE" | "PHYSICAL" | null;
    city?: string | null;
  }) {
    const params = new URLSearchParams();
    const category = next.category !== undefined ? next.category : activeCategory;
    const locationType = next.locationType !== undefined ? next.locationType : activeLocationType;
    const city = next.city !== undefined ? next.city : activeCity;
    if (category) params.set("category", category);
    if (locationType) params.set("locationType", locationType);
    if (city) params.set("city", city);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function submitCity() {
    goTo({ city: cityInput.trim() || null });
  }

  const hasActiveFilter = Boolean(activeCategory || activeLocationType || activeCity);

  return (
    <div className="mb-4 rounded-sm border border-border bg-surface p-3">
      <p className="text-xs text-ivory-muted mb-2">{t("filterLabel")}</p>
      <div className="flex flex-wrap gap-2">
        <select
          value={activeCategory ?? ""}
          onChange={(e) => goTo({ category: e.target.value || null })}
          className="flex-1 min-w-[9rem] bg-surface-raised border border-border rounded-sm px-2 py-1.5 text-sm text-ivory focus:outline-none focus:border-gold"
        >
          <option value="">{t("filterAnyCategory")}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={activeLocationType ?? ""}
          onChange={(e) => goTo({ locationType: (e.target.value || null) as "ONLINE" | "PHYSICAL" | null })}
          className="flex-1 min-w-[9rem] bg-surface-raised border border-border rounded-sm px-2 py-1.5 text-sm text-ivory focus:outline-none focus:border-gold"
        >
          <option value="">{t("filterAnyLocationType")}</option>
          <option value="ONLINE">{t("filterOnline")}</option>
          <option value="PHYSICAL">{t("filterPhysical")}</option>
        </select>
        <div className="flex flex-1 min-w-[9rem] gap-1">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitCity();
            }}
            onBlur={submitCity}
            placeholder={t("filterCityPlaceholder")}
            maxLength={100}
            className="flex-1 min-w-0 bg-surface-raised border border-border rounded-sm px-2 py-1.5 text-sm text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold"
          />
          <button
            type="button"
            onClick={submitCity}
            aria-label={t("filterCitySearch")}
            className="shrink-0 rounded-sm border border-border px-2 text-sm text-ivory-muted hover:border-gold hover:text-gold"
          >
            {t("filterCitySearch")}
          </button>
        </div>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setCityInput("");
              goTo({ category: null, locationType: null, city: null });
            }}
            className="text-sm text-ivory-muted hover:text-gold px-2"
          >
            {t("filterReset")}
          </button>
        )}
      </div>
    </div>
  );
}
