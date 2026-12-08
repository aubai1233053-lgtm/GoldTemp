import { CircleAlert, CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back ? (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-2 text-xs text-mist transition-colors hover:text-gold-light">
            <span aria-hidden className="flip-rtl inline-block">
              ←
            </span>
            {back.label}
          </Link>
        ) : null}
        <h1 className="font-display text-4xl font-light text-ivory [:lang(ar)_&]:text-3xl [:lang(ar)_&]:font-normal">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}

const toneStyles = {
  success: "border-success/35 bg-success/[0.06] text-success",
  warning: "border-gold/35 bg-gold/[0.06] text-gold-light",
  danger: "border-danger/40 bg-danger/[0.06] text-danger",
  info: "border-[#2a251d] bg-ink-2 text-mist",
};

export function Notice({ tone = "info", children, className }: { tone?: keyof typeof toneStyles; children: ReactNode; className?: string }) {
  const Icon = tone === "success" ? CircleCheck : tone === "info" ? Info : CircleAlert;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-3 border px-4 py-3 text-sm leading-relaxed", toneStyles[tone], className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

const badgeStyles = {
  gold: "border-gold/40 text-gold-light",
  muted: "border-[#3a3226] text-mist",
  success: "border-success/40 text-success",
  danger: "border-danger/40 text-danger",
};

export function Badge({ tone = "muted", children }: { tone?: keyof typeof badgeStyles; children: ReactNode }) {
  return <span className={cn("inline-flex items-center border px-2 py-0.5 text-[11px] leading-5", badgeStyles[tone])}>{children}</span>;
}
