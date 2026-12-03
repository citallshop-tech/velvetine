"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ProfileCard } from "@/components/ProfileCard";
import { COUNTRIES, REGION_ORDER, countryLabel, regionLabel, nameFor } from "@/lib/countries";
import { PhotoManager, type PhotoData } from "@/components/PhotoManager";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - alla dejting-
// matchningsfält/profilfrågor/intressen/skrytprylar/ramar/bakgrunder är
// borttagna. Kvar: bild(er), bio, yrke (occupation - syns på
// kurssidan, t.ex. "Personlig tränare"), stad/land, samt GDPR-export.
export function ProfileEditForm({
  displayName,
  age,
  tierName,
  tierLevel,
  verified,
  initialBio,
  initialOccupation,
  initialLocationCity,
  initialLocationCountry,
  initialPhotos,
}: {
  displayName: string;
  age: number;
  tierName: string | null;
  tierLevel: number | null;
  verified: boolean;
  initialBio: string;
  initialOccupation: string;
  initialLocationCity: string;
  initialLocationCountry: string | null;
  initialPhotos: PhotoData[];
}) {
  const t = useTranslations("Profile");
  const locale = useLocale();

  const [bio, setBio] = useState(initialBio);
  const [occupation, setOccupation] = useState(initialOccupation);
  const [locationCity, setLocationCity] = useState(initialLocationCity);
  const [locationCountry, setLocationCountry] = useState(initialLocationCountry ?? "");
  const [aboutStatus, setAboutStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [photos, setPhotos] = useState(initialPhotos);

  async function saveAbout() {
    setAboutStatus("saving");
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bio,
        occupation,
        locationCity,
        locationCountry: locationCountry || null,
      }),
    });
    setAboutStatus("saved");
    setTimeout(() => setAboutStatus("idle"), 2000);
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="text-ivory mb-3">{t("previewTitle")}</h2>
        <ProfileCard
          data={{
            displayName,
            age,
            tierName,
            tierLevel,
            verified,
            bio: bio || null,
            heightCm: null,
            occupation: occupation || null,
            locationCity: locationCity || null,
            locationCountry: countryLabel(locationCountry, locale),
            relationshipIntent: null,
            promptAnswers: [],
            photoUrls: [...photos].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map((p) => p.url),
          }}
        />
      </section>

      <section>
        <h2 className="text-ivory mb-1">{t("photosTitle")}</h2>
        <p className="text-sm text-ivory-muted mb-4">{t("photosSubtitle")}</p>
        <PhotoManager photos={photos} onPhotosChange={setPhotos} />
      </section>

      <section>
        <h2 className="text-ivory mb-1">{t("bioLabel")}</h2>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t("bioPlaceholder")}
          rows={4}
          maxLength={500}
          className="w-full bg-surface border border-border rounded-sm px-4 py-3 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold mt-2"
        />

        <div className="mt-4">
          <label className="text-sm text-ivory-muted block mb-1">{t("occupationLabel")}</label>
          <input
            type="text"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            placeholder={t("occupationPlaceholder")}
            maxLength={100}
            className="w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <label className="text-sm text-ivory-muted block mb-1">{t("locationCityLabel")}</label>
            <input
              type="text"
              value={locationCity}
              onChange={(e) => setLocationCity(e.target.value)}
              placeholder={t("locationCityPlaceholder")}
              maxLength={100}
              className="w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory placeholder:text-ivory-muted/50 focus:outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="text-sm text-ivory-muted block mb-1">{t("locationCountryLabel")}</label>
            <select
              value={locationCountry}
              onChange={(e) => setLocationCountry(e.target.value)}
              className="w-full bg-surface border border-border rounded-sm px-3 py-2 text-ivory focus:outline-none focus:border-gold"
            >
              <option value="">{t("locationCountryNone")}</option>
              {REGION_ORDER.map((region) => (
                <optgroup key={region} label={regionLabel(region, locale)}>
                  {COUNTRIES.filter((c) => c.region === region)
                    .slice()
                    .sort((a, b) => nameFor(a, locale).localeCompare(nameFor(b, locale), locale))
                    .map((c) => (
                      <option key={c.code} value={c.code}>
                        {nameFor(c, locale)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={saveAbout}
            disabled={aboutStatus === "saving"}
            className="px-4 py-2 rounded-sm text-sm border border-gold text-ivory hover:bg-surface-raised disabled:opacity-50"
          >
            {aboutStatus === "saving" ? t("saving") : t("save")}
          </button>
          {aboutStatus === "saved" && <span className="text-sm text-gold">{t("saved")}</span>}
        </div>
      </section>

      <section>
        <h2 className="text-ivory mb-1">{t("exportTitle")}</h2>
        <p className="text-sm text-ivory-muted mb-4">{t("exportBody")}</p>
        <a
          href="/api/profile/export"
          download
          className="inline-block px-4 py-2 rounded-sm text-sm border border-gold text-ivory hover:bg-surface-raised"
        >
          {t("exportButton")}
        </a>
      </section>
    </div>
  );
}
