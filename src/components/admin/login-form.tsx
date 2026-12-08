"use client";

import type { AdminDictionary } from "@/i18n/admin";
import type { Locale } from "@/i18n/config";
import { loginAction } from "@/lib/actions/auth";
import { ActionForm, FormStatus, SubmitButton, TextField } from "./form";

export function LoginForm({ locale, next, t }: { locale: Locale; next: string; t: AdminDictionary["login"] }) {
  return (
    <ActionForm action={loginAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <TextField name="email" type="email" label={t.email} autoComplete="username" required maxLength={200} lang="en" />
      <TextField name="password" type="password" label={t.password} autoComplete="current-password" required maxLength={200} lang="en" />
      <FormStatus />
      <SubmitButton pendingLabel={t.submitting} className="w-full">
        {t.submit}
      </SubmitButton>
    </ActionForm>
  );
}
