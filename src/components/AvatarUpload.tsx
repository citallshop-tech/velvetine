"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

export interface AvatarData {
  id: string;
  url: string;
}

// TILLAGD 2026-12-03 (se claude/velvetine-status.md): ersätter
// PhotoManager (upp till 6 bilder, "huvudbild"-val - ett dejting-
// bildgalleri) med EN profilbild, som är vad kursplattformar faktiskt
// använder (en liten bild bredvid namnet i gruppchatt/kurslistor).
// Samma /api/profile/photos-endpoint som förut, bara POST ersätter nu
// alltid eventuell befintlig bild istället för att lägga till en till.
export function AvatarUpload({
  avatar,
  onAvatarChange,
}: {
  avatar: AvatarData | null;
  onAvatarChange: (avatar: AvatarData | null) => void;
}) {
  const t = useTranslations("Profile");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/profile/photos", { method: "POST", body: formData });
    const data = await res.json();
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";

    if (!res.ok) {
      setError(data.error ?? "Något gick fel.");
      return;
    }

    onAvatarChange({ id: data.photo.id, url: data.photo.url });
  }

  async function removeAvatar() {
    if (!avatar) return;
    await fetch(`/api/profile/photos/${avatar.id}`, { method: "DELETE" });
    onAvatarChange(null);
  }

  return (
    <div className="flex items-center gap-4">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- external Blob URL, not a local asset
        <img
          src={avatar.url}
          alt=""
          className="w-20 h-20 rounded-sm object-cover border border-border shrink-0"
        />
      ) : (
        <div className="w-20 h-20 rounded-sm bg-surface-raised border border-border shrink-0" />
      )}

      <div>
        <div className="flex gap-3 items-center">
          <label className="inline-block px-3 py-2 rounded-sm text-sm border border-gold text-ivory hover:bg-surface-raised cursor-pointer">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
            {uploading ? t("uploadingPhoto") : t("changePhoto")}
          </label>
          {avatar && (
            <button
              type="button"
              onClick={removeAvatar}
              className="text-sm text-ivory-muted hover:text-gold-bright"
            >
              {t("removePhoto")}
            </button>
          )}
        </div>
        {error && <p className="text-xs text-gold-bright mt-1">{error}</p>}
      </div>
    </div>
  );
}
