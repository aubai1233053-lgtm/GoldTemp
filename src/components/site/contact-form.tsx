"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { useI18n } from "@/components/providers";
import { whatsappHref } from "@/lib/business";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "phone" | "message", string>>;

/**
 * Contact form whose real destination is the store's WhatsApp: the message is composed
 * from the fields and opened in WhatsApp (no message is stored or silently dropped).
 */
export function ContactForm({ whatsapp }: { whatsapp: string }) {
  const { t } = useI18n();
  const id = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);

  function validate(data: FormData): Errors {
    const next: Errors = {};
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name) next.name = t.contact.required;
    if (!phone) next.phone = t.contact.required;
    else if (!/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) next.phone = t.contact.invalidPhone;
    if (!message) next.message = t.contact.required;
    else if (message.length < 5) next.message = t.contact.tooShort;
    return next;
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const text = [
      t.contact.messageIntro,
      "",
      `${t.contact.messageName}: ${String(data.get("name")).trim()}`,
      `${t.contact.messagePhone}: ${String(data.get("phone")).trim()}`,
      "",
      String(data.get("message")).trim(),
    ].join("\n");
    window.open(whatsappHref(whatsapp, text), "_blank", "noopener,noreferrer");
    setSent(true);
  }

  const field = (name: keyof Errors, label: string, input: ReactNode) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="eyebrow text-[0.62rem] text-mist [:lang(ar)_&]:text-sm">
        {label}
      </label>
      {input}
      {errors[name] && (
        <p id={`${id}-${name}-error`} className="mt-2 text-sm text-danger">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      {field(
        "name",
        t.contact.name,
        <input
          id={`${id}-name`}
          name="name"
          autoComplete="name"
          maxLength={80}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
          className="field mt-2 min-h-11 text-lg"
        />,
      )}
      {field(
        "phone",
        t.contact.phoneField,
        <input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          maxLength={20}
          placeholder="+964 7xx xxx xxxx"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? `${id}-phone-error` : undefined}
          className="field mt-2 min-h-11 text-lg [:lang(ar)_&]:text-end"
        />,
      )}
      {field(
        "message",
        t.contact.message,
        <textarea
          id={`${id}-message`}
          name="message"
          rows={5}
          maxLength={1000}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? `${id}-message-error` : undefined}
          className="field mt-2 resize-none text-lg leading-relaxed"
        />,
      )}
      <div className="flex flex-col gap-5 pt-2 sm:flex-row sm:items-center">
        <button type="submit" className="btn btn-gold min-h-11">
          <WhatsAppIcon size={16} />
          {t.contact.submit}
        </button>
        <p className={cn("flex items-start gap-2 text-sm", sent ? "text-success" : "text-mist")} role="status">
          {sent && <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
          {sent ? t.contact.opened : t.contact.formText}
        </p>
      </div>
    </form>
  );
}
