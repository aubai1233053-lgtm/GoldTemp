"use client";

import type { AdminDictionary } from "@/i18n/admin";
import type { Locale } from "@/i18n/config";
import { changePasswordAction, signOutOthersAction } from "@/lib/actions/auth";
import { ActionForm, FormStatus, Section, SubmitButton, TextField } from "./form";

export function ChangePasswordForm({ locale, t, common }: { locale: Locale; t: AdminDictionary["account"]; common: AdminDictionary["common"] }) {
  return (
    <ActionForm action={changePasswordAction} resetOnSuccess>
      <Section title={t.changePassword}>
        <input type="hidden" name="locale" value={locale} />
        <div className="grid gap-5 md:grid-cols-3">
          <TextField name="current" type="password" label={t.current} autoComplete="current-password" required lang="en" maxLength={200} />
          <TextField name="next" type="password" label={t.next} autoComplete="new-password" required minLength={12} help={t.weak} lang="en" maxLength={200} />
          <TextField name="confirm" type="password" label={t.confirm} autoComplete="new-password" required lang="en" maxLength={200} />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-4">
          <FormStatus className="me-auto" />
          <SubmitButton pendingLabel={common.saving}>{t.changePassword}</SubmitButton>
        </div>
      </Section>
    </ActionForm>
  );
}

export function SignOutOthersForm({ locale, t }: { locale: Locale; t: AdminDictionary["account"] }) {
  return (
    <ActionForm action={signOutOthersAction} className="flex flex-wrap items-center justify-between gap-4 border border-[#241f18] p-5">
      <input type="hidden" name="locale" value={locale} />
      <FormStatus className="flex-1" />
      <SubmitButton pendingLabel="…" variant="default">
        {t.signOutOthers}
      </SubmitButton>
    </ActionForm>
  );
}
