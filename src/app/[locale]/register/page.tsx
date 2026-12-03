"use client";

import { useState, FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - kön/vem man
// söker/särskild-kategori-samtycke hörde till dejting-matchningen och
// är borttaget tillsammans med de fälten ur schemat.
export default function RegisterPage() {
  const router = useRouter();
  const t = useTranslations("Register");
  const c = useTranslations("Common");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);

    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
        displayName: form.get("displayName"),
        birthDate: form.get("birthDate"),
      }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? c("genericError"));
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <AppHeader logoHref="/" />
        <h1 className="font-display text-2xl text-ivory mb-2">{t("title")}</h1>
        <p className="text-ivory-muted mb-8">{t("subtitle")}</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Field
            id="displayName"
            name="displayName"
            label={t("nameLabel")}
            autoComplete="name"
            required
          />
          <Field
            id="email"
            name="email"
            type="email"
            label={t("emailLabel")}
            autoComplete="email"
            required
          />
          <Field
            id="password"
            name="password"
            type="password"
            label={t("passwordLabel")}
            autoComplete="new-password"
            minLength={8}
            required
          />
          <Field
            id="birthDate"
            name="birthDate"
            type="date"
            label={t("birthDateLabel")}
            required
          />

          {error && <p className="text-sm text-gold-bright">{error}</p>}

          <p className="text-xs text-ivory-muted">
            {t.rich("termsAcknowledgement", {
              terms: (chunks) => (
                <Link href="/villkor" className="text-gold hover:text-gold-bright">
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link href="/integritetspolicy" className="text-gold hover:text-gold-bright">
                  {chunks}
                </Link>
              ),
            })}
          </p>

          <Button type="submit" disabled={loading} className="mt-2">
            {loading ? t("submitLoading") : t("submit")}
          </Button>
        </form>

        <p className="text-sm text-ivory-muted mt-8">
          {t("alreadyMember")}{" "}
          <Link href="/login" className="text-gold hover:text-gold-bright">
            {t("login")}
          </Link>
        </p>

        <AppFooter />
      </div>
    </div>
  );
}
