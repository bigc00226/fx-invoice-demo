import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { CircleCheck, CircleX, Clock, ShieldCheck, TriangleExclamationPoint } from "lucide-react";
import type { Display } from "@/lib/reconcile";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ---------- 判定バッジ ---------- */

const STATUS_STYLE: Record<Display, { label: string; cls: string; dot: string; icon: typeof CircleCheck }> = {
  OK: { label: "OK", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500", icon: CircleCheck },
  REVIEW: { label: "要確認", cls: "bg-amber-50 text-amber-800 ring-amber-600/25", dot: "bg-amber-500", icon: TriangleExclamationPoint },
  NG: { label: "NG", cls: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500", icon: CircleX },
  PENDING: { label: "書類待ち", cls: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400", icon: Clock },
  CONFIRMED: { label: "確認済み", cls: "bg-teal-50 text-teal-700 ring-teal-600/20", dot: "bg-teal-500", icon: ShieldCheck },
};

export function statusLabel(s: Display) {
  return STATUS_STYLE[s].label;
}

export function StatusBadge({ status, size = "md" }: { status: Display; size?: "sm" | "md" | "lg" }) {
  const st = STATUS_STYLE[status];
  const Icon = st.icon;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full font-semibold ring-1 ring-inset whitespace-nowrap",
        st.cls,
        size === "sm" && "px-2 py-0.5 text-[11px]",
        size === "md" && "px-2.5 py-0.5 text-xs",
        size === "lg" && "px-3.5 py-1.5 text-sm",
      )}
    >
      <Icon className={size === "lg" ? "size-4" : "size-3.5"} strokeWidth={2.2} />
      {st.label}
    </span>
  );
}

export const STATUS_CELL: Record<Display, string> = {
  OK: "bg-emerald-500 text-white",
  REVIEW: "bg-amber-400 text-amber-950",
  NG: "bg-rose-600 text-white",
  PENDING: "bg-slate-300 text-slate-700",
  CONFIRMED: "bg-teal-600 text-white",
};

/* ---------- カード・ボタン ---------- */

/** 背景色・枠線色を className で指定したときは既定の白・グレーを付けない（同じ種類のクラスが競合しないように） */
const HAS_BG = /(^|\s)bg-/;
const HAS_BORDER_COLOR = /(^|\s)border-(slate|gray|teal|emerald|amber|rose|brand|sky|white|black|transparent|\[)/;

export function Card({ className, children, ...rest }: ComponentProps<"div">) {
  const c = className ?? "";
  return (
    <div
      className={cx(
        "rounded-xl border shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
        !HAS_BG.test(c) && "bg-white",
        !HAS_BORDER_COLOR.test(c) && "border-slate-200/90",
        c,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, sub, icon, right }: { title: ReactNode; sub?: ReactNode; icon?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <div className="mt-0.5 text-brand-600">{icon}</div>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-snug text-ink">{title}</h3>
          {sub && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm shadow-brand-900/10 disabled:bg-slate-300",
  secondary: "bg-white text-ink ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:text-slate-400",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-ink disabled:text-slate-300",
  danger: "bg-rose-600 text-white hover:bg-rose-700 disabled:bg-slate-300",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm disabled:bg-slate-300",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: ComponentProps<"button"> & { variant?: BtnVariant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-9 px-3.5 text-[13px]",
        size === "lg" && "h-11 px-5 text-sm",
        BTN[variant],
        className,
      )}
      {...rest}
    />
  );
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-9 px-3.5 text-[13px]",
        size === "lg" && "h-11 px-5 text-sm",
        BTN[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}

/* ---------- ページ見出し ---------- */

export function PageHeader({
  step,
  title,
  description,
  actions,
}: {
  step?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {step && <div className="mb-1.5 text-xs font-semibold tracking-wide text-brand-600">{step}</div>}
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Pill({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "brand" | "amber" | "rose" | "emerald" | "teal"; className?: string }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    brand: "bg-brand-50 text-brand-700",
    amber: "bg-amber-50 text-amber-800",
    rose: "bg-rose-50 text-rose-700",
    emerald: "bg-emerald-50 text-emerald-700",
    teal: "bg-teal-50 text-teal-700",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <span className="rounded border border-slate-300 bg-slate-50 px-1 py-px font-mono text-[11px] text-slate-600">{children}</span>;
}

export function Note({ children, tone = "brand", icon }: { children: ReactNode; tone?: "brand" | "amber" | "slate"; icon?: ReactNode }) {
  const tones = {
    brand: "border-brand-200 bg-brand-50/70 text-brand-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    slate: "border-slate-200 bg-slate-50 text-slate-700",
  };
  return (
    <div className={cx("flex gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed", tones[tone])}>
      {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
