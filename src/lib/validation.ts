import { z } from "zod";

// FÖRENKLAD 2026-12-03 (se claude/velvetine-status.md) - gender/
// seekingGender/consentSpecialCategory hörde till dejting-matchningen
// (GDPR-särskild-kategori-samtycke för att behandla kön/sexuell
// läggning) och behövs inte för en kursplattform.
export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("Ange en giltig e-postadress"),
  password: z.string().min(8, "Lösenordet måste vara minst 8 tecken"),
  displayName: z.string().trim().min(2, "Namnet är för kort").max(50),
  birthDate: z.coerce.date({ error: "Ange ett giltigt födelsedatum" }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginSchema>;
