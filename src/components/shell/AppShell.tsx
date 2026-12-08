"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Bell,
  Gauge,
  House,
  ListChecks,
  Mail,
  RotateCcw,
  ScanText,
  Settings2,
  Sheet,
  X,
} from "lucide-react";
import { dispatch, useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import { availableEmails } from "@/lib/run";
import { Button, cx } from "@/components/ui";
import { Portal } from "@/components/Portal";

const NAV = [
  { href: "/", label: "はじめに", sub: "全体の流れ", icon: House },
  { href: "/inbox", label: "受信メール", sub: "Gmail の書類", icon: Mail, step: 1 },
  { href: "/import", label: "取込・OCR", sub: "自動で読み取り", icon: ScanText, step: 2 },
  { href: "/sheet", label: "確認用シート", sub: "HKD 照合・判定", icon: Sheet, step: 3 },
  { href: "/history", label: "履歴リスト", sub: "判定結果の一覧", icon: ListChecks, step: 4 },
  { href: "/logs", label: "ログ・通知", sub: "二重取込の防止", icon: Bell },
  { href: "/settings", label: "設定・辞書", sub: "判定基準を変える", icon: Settings2 },
  { href: "/ocr", label: "OCR方式とコスト", sub: "比較と月額の目安", icon: Gauge },
] as const;

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#213a60" />
      <path d="M9 11.5h9.5M9 16h7M9 20.5h9.5" stroke="#c3d4ea" strokeWidth="2" strokeLinecap="round" />
      <circle cx="22.5" cy="19.5" r="4.6" fill="#34d399" />
      <path d="m20.6 19.6 1.4 1.4 2.6-2.8" stroke="#064e3b" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function useBadges() {
  const state = useDemoState();
  const evals = useEvaluations();
  const unprocessed = availableEmails(state).filter((e) => !state.processedMessageIds.includes(e.messageId)).length;
  const attention = evals.filter((e) => e.display === "REVIEW" || e.display === "NG").length;
  return {
    "/inbox": unprocessed ? { text: `未処理 ${unprocessed}`, tone: "brand" as const } : null,
    "/sheet": attention ? { text: `要対応 ${attention}`, tone: "amber" as const } : null,
    "/logs": state.notifications.length ? { text: `通知 ${state.notifications.length}`, tone: "slate" as const } : null,
  } as Record<string, { text: string; tone: "brand" | "amber" | "slate" } | null>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const badges = useBadges();
  const [confirmReset, setConfirmReset] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <Logo />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span className="truncate text-[15px] font-bold tracking-tight text-ink">外貨インボイス照合システム</span>
                <span className="rounded bg-amber-400 px-1.5 py-px text-[10px] font-bold tracking-wider text-amber-950">DEMO</span>
              </div>
              <div className="hidden truncate text-[11px] text-slate-500 sm:block">
                Gmail × OCR × Google スプレッドシート（GAS）｜インターバンク様 ご提案用（データはすべて架空です）
              </div>
            </div>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)} title="デモの状態を最初に戻します">
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">最初からやり直す</span>
            </Button>
          </div>
        </div>
        {/* スマホ用ナビ */}
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-2 py-1.5 lg:hidden">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cx(
                "flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium",
                isActive(n.href) ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              <n.icon className="size-3.5" />
              {n.label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="flex flex-1">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
            {NAV.map((n, i) => {
              const active = isActive(n.href);
              const badge = hydrated ? badges[n.href] : null;
              return (
                <div key={n.href}>
                  {i === 5 && <div className="mx-2 my-2.5 border-t border-slate-100" />}
                  <Link
                    href={n.href}
                    className={cx(
                      "group flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors",
                      active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-50 hover:text-ink",
                    )}
                  >
                    <span
                      className={cx(
                        "flex size-7 shrink-0 items-center justify-center rounded-md",
                        active ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200",
                      )}
                    >
                      <n.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
                        {"step" in n && <span className={cx("text-[10px] font-bold", active ? "text-brand-500" : "text-slate-400")}>STEP{n.step}</span>}
                        {n.label}
                      </span>
                      <span className="block truncate text-[11px] text-slate-400">{n.sub}</span>
                    </span>
                    {badge && (
                      <span
                        className={cx(
                          "shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold",
                          badge.tone === "brand" && "bg-brand-600 text-white",
                          badge.tone === "amber" && "bg-amber-400 text-amber-950",
                          badge.tone === "slate" && "bg-slate-200 text-slate-600",
                        )}
                      >
                        {badge.text}
                      </span>
                    )}
                  </Link>
                </div>
              );
            })}
          </nav>
          <div className="m-3 rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            このデモは画面の動きを再現したものです。納品するシステムは
            <b className="font-semibold text-slate-700"> Google スプレッドシート ＋ GAS </b>
            で動き、Google Workspace 内で完結します。
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className={cx("mx-auto max-w-[1400px] px-4 py-6 lg:px-8 lg:py-8", hydrated ? "animate-fade-in" : "opacity-0")}>
            {children}
          </div>
        </main>
      </div>

      {confirmReset && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => setConfirmReset(false)}>
          <div className="w-full max-w-md animate-fade-up rounded-xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <h2 className="text-base font-bold text-ink">デモを最初からやり直しますか？</h2>
              <button type="button" onClick={() => setConfirmReset(false)} className="text-slate-400 hover:text-slate-600" aria-label="閉じる">
                <X className="size-5" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              取込結果・確認の記録・ログ・設定の変更をすべて消して、メールが届いたばかりの状態に戻します。
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setConfirmReset(false)}>キャンセル</Button>
              <Button
                variant="primary"
                onClick={() => {
                  dispatch({ type: "RESET" });
                  setConfirmReset(false);
                }}
              >
                <RotateCcw className="size-4" />
                やり直す
              </Button>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
