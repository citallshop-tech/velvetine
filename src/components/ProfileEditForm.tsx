"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { COUNTRIES, REGION_ORDER, countryLabel, regionLabel, nameFor } from "@/lib/countries";
import { PhotoManager, type PhotoData } from "@/components/PhotoManager";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - alla dejting-
// matchningsfält/profilfrågor/intressen/skrytprylar/ramar/bakgrunder är
// borttagna. Kvar: bild(er), bio, yrke (occupation - syns på
// kurssidan, t.ex. "Personlig tränare"), stad/land, samt GDPR-export.
//
// BORTTAGET 2026-12-03 (andra passet, se claude/velvetine-status.md) -
// förhandsvisningen använde tidigare <ProfileCard>, ett svep-kort byggt
// för dejting-bläddringsflödet (namn+ålder, bläddringspilar över fotot,
// en diamant/hjärta-liknande nivåbadge i hörnet). Deltagare bläddrar
// inte längre bland PROFILER (bara bland KURSER), så det kortet gav
// sidan ett dejting-utseende trots att allt annat var omskrivet.
// Ersatt med en enkel, platt sammanfattning utan svep-UI.
export function ProfileEditForm({
  displayName,
  verified,
  initialBio,
  initialOccupation,
  initialLocationCity,
  initialLocationCountry,
  initialPhotos,
}: {
  displayName: string;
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
        <div className="border border-border rounded-sm bg-surface p-5 flex gap-4 items-start">
          {photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- external Blob URLs, not local assets
            <img
              src={[...photos].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))[0].url}
              alt={displayName}
              className="w-20 h-20 rounded-sm object-cover border border-border shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-sm bg-surface-raised border border-border shrink-0 flex items-center justify-center">
              <span className="font-display italic text-3xl text-gold">
                {displayName ? displayName.charAt(0).toUpperCase() : "?"}
              </span>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-ivory">
              {displayName || "—"}
              {verified && (
                <span className="text-gold ml-1.5 text-sm" title={t("verifiedTitle")}>
                  ✓
                </span>
              )}
            </p>
            {(occupation || locationCity || locationCountry) && (
              <p className="text-sm text-ivory-muted mt-0.5">
                {[occupation, [locationCity, countryLabel(locationCountry, locale)].filter(Boolean).join(", ")]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {bio && <p className="text-sm text-ivory-muted mt-2">{bio}</p>}
          </div>
        </div>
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
