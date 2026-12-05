"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

interface ImageRow {
  id: string;
  url: string;
  order: number;
}

// NY 2026-12-04 (på Christoffers fråga: kan kursledare lägga in bilder
// för att locka kunder, t.ex. visa upp exempel på en konst- eller
// sykurs?) - ett litet bildgalleri på kurssidan. PUBLIKT (samma princip
// som kursbeskrivningen - det är marknadsföring, ska synas även för en
// besökare utan konto), men bara kursledaren kan ladda upp/ta bort.
export function CourseGallery({
  courseId,
  isInstructor,
}: {
  courseId: string;
  isInstructor: boolean;
}) {
  const t = useTranslations("Course");
  const [images, setImages] = useState<ImageRow[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // NY 2026-12-04 (Christoffer testade: miniatyrerna var för små för att
  // se vad bilderna faktiskt visar, och gick inte att zooma) - klick på
  // en bild öppnar den i helskärm.
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    const res = await fetch(`/api/courses/${courseId}/images`);
    if (res.ok) {
      const data = await res.json();
      setImages(data.images);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/courses/${courseId}/images`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        await load();
      } else {
        setError(data?.error ?? t("imageUploadFailed"));
      }
    } catch {
      setError(t("imageUploadFailed"));
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(imageId: string) {
    await fetch(`/api/courses/${courseId}/images/${imageId}`, { method: "DELETE" });
    await load();
  }

  if (images === null) return null;
  if (!isInstructor && images.length === 0) return null;

  return (
    <div className="max-w-md mx-auto w-full px-4 pb-4">
      <div className="border border-border rounded-sm p-3">
        <p className="text-xs text-ivory-muted mb-2">{t("galleryTitle")}</p>
        {images.length === 0 ? (
          <p className="text-xs text-ivory-muted mb-2">{t("noImages")}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 mb-2">
            {images.map((img) => (
              <div key={img.id} className="relative aspect-square rounded-sm overflow-hidden bg-surface-raised">
                <button
                  type="button"
                  onClick={() => setLightboxUrl(img.url)}
                  className="block w-full h-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- external Blob URLs */}
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
                {isInstructor && (
                  <button
                    onClick={() => handleDelete(img.id)}
                    className="absolute top-1 right-1 bg-ink/70 text-ivory text-xs rounded-sm px-1.5 py-0.5 hover:bg-wine"
                  >
                    {t("removeImage")}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {isInstructor && images.length < 8 && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full py-2 rounded-sm border border-gold text-gold hover:bg-gold/10 disabled:opacity-50 transition-colors text-sm"
            >
              {uploading ? t("imageUploading") : t("addImage")}
            </button>
          </>
        )}
        {error && <p className="text-xs text-ivory-muted mt-1">{error}</p>}
      </div>

      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-ink/90 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 text-ivory text-2xl leading-none hover:text-gold"
            aria-label={t("closeImage")}
          >
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- external Blob URLs */}
          <img
            src={lightboxUrl}
            alt=""
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
