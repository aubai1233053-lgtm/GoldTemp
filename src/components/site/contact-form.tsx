"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Magnetic } from "@/components/motion/magnetic";
import { useI18n } from "@/components/providers";
import { whatsappHref } from "@/lib/business";
import { cn } from "@/lib/utils";

type Field = "name" | "phone" | "message";
type Errors = Partial<Record<Field, string>>;

/** How long the send button shows its confirmation (check mark, ring of light). */
const CONFIRM_MS = 2600;

/**
 * Local copy (not yet in the dictionaries): the confirmation offers the composed message as a link
 * right where the visitor is, in case the new tab was blocked (no WhatsApp button sits above the form).
 */
const copy = {
  ar: { opened: "تم فتح واتساب مع رسالتكم. إذا لم يُفتح،", openLink: "افتحوه من هنا" },
  en: { opened: "WhatsApp has been opened with your message. If it did not open,", openLink: "open it here" },
} as const;

function CheckMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <path d="M5 12.6 9.6 17 19 7.4" pathLength={1} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Contact form whose real destination is the store's WhatsApp: the message is composed
 * from the fields and opened in WhatsApp (no message is stored or silently dropped).
 * Fields are underlined; the line draws in gold from the reading start on focus and the label floats up.
 */
export function ContactForm({ whatsapp }: { whatsapp: string }) {
  const { locale, t } = useI18n();
  const c = copy[locale];
  const id = useId();
  const [errors, setErrors] = useState<Errors>({});
  /** The WhatsApp link of the last message sent (null until one is sent). */
  const [sentHref, setSentHref] = useState<string | null>(null);
  const sent = sentHref !== null;
  /** Increments on every successful send: replays the confirmation. */
  const [burst, setBurst] = useState(0);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [confirming, burst]);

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
    const href = whatsappHref(whatsapp, text);
    window.open(href, "_blank", "noopener,noreferrer");
    setSentHref(href);
    setBurst((n) => n + 1);
    setConfirming(true);
  }

  /** An error clears as soon as its field is edited; the full check runs again on send. */
  function onInput(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name as Field;
    if (!errors[name]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  const field = (name: Field, label: string, input: ReactNode, multiline = false) => (
    <div className={cn("cf-field", multiline && "cf-field--multiline")} data-invalid={errors[name] ? "" : undefined}>
      <label htmlFor={`${id}-${name}`} className="cf-label">
        {label}
      </label>
      {input}
      <span className="cf-line" aria-hidden="true" />
      {errors[name] && (
        <p id={`${id}-${name}-error`} className="cf-error">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={onSubmit} onInput={onInput} noValidate className="cf space-y-9 sm:space-y-10">
      <div className="grid gap-9 sm:grid-cols-2 sm:gap-x-10">
        {field(
          "name",
          t.contact.name,
          <input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            maxLength={80}
            placeholder=" "
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            className="cf-input"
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
            className="cf-input tabular-nums [:lang(ar)_&]:text-end"
          />,
        )}
      </div>
      {field(
        "message",
        t.contact.message,
        <textarea
          id={`${id}-message`}
          name="message"
          rows={5}
          maxLength={1000}
          placeholder=" "
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? `${id}-message-error` : undefined}
          className="cf-input cf-textarea"
        />,
        true,
      )}
      <div className="flex flex-col gap-6 pt-3 sm:flex-row sm:items-center sm:gap-8">
        <Magnetic className="cf-submit-wrap" strength={0.3}>
          <span className="relative inline-flex w-full sm:w-auto">
            <button type="submit" className="btn btn-gold cf-submit" data-confirm={confirming ? "" : undefined}>
              <span className="cf-submit-icon" aria-hidden="true">
                <WhatsAppIcon size={18} className="cf-icon-wa" />
                <CheckMark key={burst} className="cf-icon-check" />
              </span>
              {t.contact.submit}
            </button>
            {burst > 0 && <span key={burst} className="cf-burst" aria-hidden="true" />}
          </span>
        </Magnetic>
        <p className={cn("cf-status", sent && "cf-status--sent")} role="status">
          {sent && <CheckMark key={burst} className="cf-status-check" />}
          <span key={sent ? `sent-${burst}` : "idle"} className="cf-status-text">
            {sentHref ? (
              <>
                {c.opened}{" "}
                <a href={sentHref} target="_blank" rel="noopener noreferrer" className="cf-status-link">
                  {c.openLink}
                </a>
                .
              </>
            ) : (
              t.contact.formText
            )}
          </span>
        </p>
      </div>
    </form>
  );
}
