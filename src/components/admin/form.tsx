"use client";

import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import {
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useId,
  useRef,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import type { ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

type ServerAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;
type FormContextValue = { state: ActionState; pending: boolean };

const FormContext = createContext<FormContextValue>({ state: null, pending: false });

export function useActionForm(): FormContextValue {
  return use(FormContext);
}

export function useFieldError(name: string): string | undefined {
  const { state } = use(FormContext);
  return state && !state.ok ? state.errors?.[name] : undefined;
}

/**
 * A form bound to a server action. Submitting through a transition (instead of `<form action>`)
 * keeps what the user typed when the server returns validation errors.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  id,
}: {
  action: ServerAction;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  id?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state) return;
    if (state.ok && resetOnSuccess) ref.current?.reset();
    if (!state.ok && state.errors) {
      const first = Object.keys(state.errors)[0];
      if (first) ref.current?.querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`)?.focus();
    }
  }, [state, resetOnSuccess]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  return (
    <FormContext value={{ state, pending }}>
      <form ref={ref} id={id} onSubmit={onSubmit} className={className} aria-busy={pending}>
        {children}
      </form>
    </FormContext>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  className,
  variant = "primary",
}: {
  children: ReactNode;
  pendingLabel: string;
  className?: string;
  variant?: "primary" | "default" | "danger";
}) {
  const { pending } = useActionForm();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "admin-btn",
        variant === "primary" && "admin-btn-primary",
        variant === "danger" && "admin-btn-danger",
        className,
      )}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Announces the result of the last submission. */
export function FormStatus({ className }: { className?: string }) {
  const { state, pending } = useActionForm();
  return (
    <p role="status" aria-live="polite" className={cn("min-h-5 text-sm", className)}>
      {!pending && state?.message ? (
        <span
          key={state.ts}
          className={cn("inline-flex items-center gap-2 animate-fade-in", state.ok ? "text-success" : "text-danger")}
        >
          {state.ok ? <Check className="size-4" aria-hidden /> : <CircleAlert className="size-4" aria-hidden />}
          {state.message}
        </span>
      ) : null}
    </p>
  );
}

/** Sticky footer with the status message and the submit button. */
export function FormActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-end gap-4 border-t border-[#241f18] bg-ink/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8",
        className,
      )}
    >
      <FormStatus className="me-auto" />
      {children}
    </div>
  );
}

type FieldShellProps = {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  id: string;
  className?: string;
  children: ReactNode;
  hint?: ReactNode;
};

function FieldShell({ label, help, error, id, className, children, hint }: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-sm text-ivory/90">
        <span>{label}</span>
        {hint ? <span className="text-xs text-mist">{hint}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : help ? (
        <p id={`${id}-help`} className="text-xs leading-relaxed text-mist">
          {help}
        </p>
      ) : null}
    </div>
  );
}

type TextFieldProps = {
  name: string;
  label: ReactNode;
  defaultValue?: string | number | null;
  help?: ReactNode;
  hint?: ReactNode;
  /** Language of the content (sets dir/lang so Arabic and English are typed naturally). */
  lang?: "ar" | "en";
  multiline?: boolean;
  rows?: number;
  className?: string;
} & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "required" | "placeholder" | "maxLength" | "minLength" | "inputMode" | "autoComplete" | "min" | "max" | "step" | "pattern" | "disabled"
>;

export function TextField({
  name,
  label,
  defaultValue,
  help,
  hint,
  lang,
  multiline,
  rows = 5,
  className,
  ...rest
}: TextFieldProps) {
  const id = useId();
  const error = useFieldError(name);
  const describedBy = error ? `${id}-error` : help ? `${id}-help` : undefined;
  const common = {
    id,
    name,
    defaultValue: defaultValue ?? "",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: "admin-input",
    lang,
    dir: lang ? (lang === "ar" ? "rtl" : "ltr") : undefined,
  } as const;

  return (
    <FieldShell label={label} help={help} hint={hint} error={error} id={id} className={className}>
      {multiline ? (
        <textarea
          {...common}
          rows={rows}
          required={rest.required}
          placeholder={rest.placeholder}
          maxLength={rest.maxLength}
          disabled={rest.disabled}
        />
      ) : (
        <input {...common} {...rest} type={rest.type ?? "text"} />
      )}
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  defaultValue,
  options,
  help,
  className,
}: {
  name: string;
  label: ReactNode;
  defaultValue?: string;
  options: { value: string; label: string }[];
  help?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} help={help} error={error} id={id} className={className}>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        className="admin-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : help ? `${id}-help` : undefined}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function Toggle({
  name,
  label,
  defaultChecked,
  help,
  className,
  value,
}: {
  name: string;
  label: ReactNode;
  defaultChecked?: boolean;
  help?: ReactNode;
  className?: string;
  value?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          name={name}
          value={value ?? "on"}
          defaultChecked={defaultChecked}
          aria-describedby={help ? `${id}-help` : undefined}
          className="peer size-5 cursor-pointer appearance-none rounded-[2px] border border-[#3a3226] bg-ink transition-colors checked:border-gold checked:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        />
        <Check
          className="pointer-events-none absolute inset-0 m-auto size-3.5 text-ink opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="flex flex-col gap-1">
        <label htmlFor={id} className="cursor-pointer text-sm text-ivory/90">
          {label}
        </label>
        {help ? (
          <span id={`${id}-help`} className="text-xs leading-relaxed text-mist">
            {help}
          </span>
        ) : null}
      </span>
    </div>
  );
}

/** Generic error slot for fields rendered without the helpers above. */
export function FieldError({ name, className }: { name: string; className?: string }) {
  const error = useFieldError(name);
  return error ? <p className={cn("text-xs text-danger", className)}>{error}</p> : null;
}

/** Submit button that asks for confirmation first (works inside plain and action forms). */
export function ConfirmButton({
  message,
  children,
  className,
  name,
  value,
  ariaLabel,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  name?: string;
  value?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={className ?? "admin-btn admin-btn-danger"}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** Two columns: Arabic and English side by side (stacked on small screens). */
export function Bilingual({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-5 md:grid-cols-2", className)}>{children}</div>;
}

export function Section({
  title,
  description,
  children,
  className,
  id,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("admin-card p-5 sm:p-7", className)} aria-labelledby={id ? `${id}-title` : undefined}>
      <header className="mb-6">
        <h2 id={id ? `${id}-title` : undefined} className="font-display text-2xl text-ivory [:lang(ar)_&]:text-xl">
          {title}
        </h2>
        {description ? <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-mist">{description}</p> : null}
      </header>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}
