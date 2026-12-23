"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

// TILLAGD 2026-12-23 (Christoffer: "man ska kunna ladda ner den på allt" -
// man kunde tidigare bara installera appen om man råkade se Chromes egen
// diskreta ikon i adressfältet. De flesta märkte den aldrig. Den här
// knappen/rutan gör det tydligt och synligt på alla plattformar:
//
// - Android / Desktop Chrome/Edge: fångar webbläsarens eget
//   "beforeinstallprompt"-event och visar en tydlig knapp som triggar det
//   riktiga installationsfönstret.
// - iPhone/iPad (Safari): Apple tillåter INGEN automatisk installation -
//   det går bara via Dela-menyn -> "Lägg till på hemskärmen". Det kan ingen
//   webbplats ändra på, så vi visar tydliga steg-för-steg-instruktioner
//   istället.
// - Redan installerad (körs i "standalone"-läge): visar ingenting.
// - Övriga webbläsare (t.ex. Firefox) som varken stödjer
//   beforeinstallprompt eller är iOS: visar en kort, ärlig notis om att
//   Chrome/Edge/Safari behövs för installation.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    nav.standalone === true
  );
}

function isIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function InstallAppButton() {
  const t = useTranslations("InstallApp");
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [ios, setIos] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIos());
    setChecked(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!checked || installed || dismissed) return null;

  // Android / Desktop Chrome/Edge - den riktiga, inbyggda dialogen.
  if (deferredPrompt) {
    return (
      <div className="border border-gold rounded-sm bg-surface-raised p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-ivory">{t("title")}</p>
          <p className="text-xs text-ivory-muted mt-1">{t("bodyNative")}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={async () => {
              await deferredPrompt.prompt();
              const choice = await deferredPrompt.userChoice;
              if (choice.outcome === "accepted") setInstalled(true);
              setDeferredPrompt(null);
            }}
            className="text-sm px-4 py-2 rounded-sm bg-gold text-ink hover:bg-gold-bright transition-colors"
          >
            {t("installButton")}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="text-xs text-ivory-muted hover:text-ivory"
          >
            {t("dismiss")}
          </button>
        </div>
      </div>
    );
  }

  // iPhone/iPad - ingen automatisk dialog finns på iOS, visa instruktioner.
  if (ios) {
    return (
      <div className="border border-gold rounded-sm bg-surface-raised p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-ivory">{t("title")}</p>
          <p className="text-xs text-ivory-muted mt-1">{t("bodyIos")}</p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-xs text-ivory-muted hover:text-ivory shrink-0"
        >
          {t("dismiss")}
        </button>
      </div>
    );
  }

  // Annan webbläsare utan installationsstöd (t.ex. Firefox) - ärlig notis,
  // ingen falsk knapp som inte skulle göra något.
  return (
    <div className="border border-border rounded-sm bg-surface p-4 mb-6 flex items-center justify-between gap-4 flex-wrap">
      <p className="text-xs text-ivory-muted">{t("bodyUnsupported")}</p>
      <button
        onClick={() => setDismissed(true)}
        className="text-xs text-ivory-muted hover:text-ivory shrink-0"
      >
        {t("dismiss")}
      </button>
    </div>
  );
}
