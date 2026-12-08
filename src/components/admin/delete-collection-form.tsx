"use client";

import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { deleteCollectionAction } from "@/lib/actions/collections";
import { ActionForm, ConfirmButton, FormStatus } from "./form";

/** Deleting a collection can be refused (it still contains pieces), so the result is shown inline. */
export function DeleteCollectionForm({
  locale,
  id,
  label,
  confirm,
  icon,
}: {
  locale: Locale;
  id: string;
  label: string;
  confirm: string;
  icon: ReactNode;
}) {
  return (
    <ActionForm action={deleteCollectionAction} className="flex flex-wrap items-center justify-between gap-4 border border-danger/25 p-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={id} />
      <FormStatus className="flex-1" />
      <ConfirmButton message={confirm}>
        {icon}
        {label}
      </ConfirmButton>
    </ActionForm>
  );
}
