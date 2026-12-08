"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Bot,
  CircleCheck,
  FileSpreadsheet,
  FolderOpen,
  ListChecks,
  Mail,
  MousePointerClick,
  Package,
  ScanText,
  Scale,
  Timer,
} from "lucide-react";
import { PARTNERS } from "@/lib/data";
import { fmtDateJa } from "@/lib/format";
import { useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import { Card, CardHeader, StatusBadge, cx } from "@/components/ui";

const FLOW = [
  { n: 1, title: "メール・スプシから取込", desc: "Gmail のラベルを定期確認し、添付（PDF・JPG・PNG）を取得。弊社INVOICE は輸出入スプシから直接読込。", href: "/inbox", icon: Mail },
  { n: 2, title: "OCR でシートに書込", desc: "書類の種類を判別し、通貨・金額・HKDレート・HKD額・合計・日付・書類番号を確認用シートへ。", href: "/import", icon: ScanText },
  { n: 3, title: "HKD を照合・判定", desc: "輸出と輸入の HKD 合計の差で OK／要確認／NG。合計・数量の不一致や表記ゆれも検知。", href: "/sheet", icon: Scale },
  { n: 4, title: "履歴リストに登録", desc: "判定結果・差額（HKD・円）・シートへのリンクを 1 行ずつ登録。ログと通知も自動。", href: "/history", icon: ListChecks },
];

const REQUIREMENTS: { req: string; detail: string; where: { label: string; href: string }[] }[] = [
  { req: "1. データの読込", detail: "特定ラベル（差出人）のメールを定期確認し添付を取得／取引先ごとのスプシから読込", where: [{ label: "受信メール", href: "/inbox" }, { label: "取込・OCR", href: "/import" }] },
  { req: "2. OCR でスプシに抽出", detail: "書類3種の判別、通貨・金額・HKDレート・HKD額・合計・日付・書類番号。2社の書式・同じ通貨2行・手書き", where: [{ label: "取込・OCR", href: "/import" }, { label: "確認用シート", href: "/sheet" }] },
  { req: "3. HKD 照合", detail: "差額で OK／要確認／NG、インボイス合計の不一致、弊社INVOICE との数量不一致、表記ゆれ（NTB→TWD）", where: [{ label: "確認用シート", href: "/sheet" }, { label: "設定・辞書", href: "/settings" }] },
  { req: "4. 履歴リスト", detail: "判定結果、差額（HKD・円）、シートのリンク", where: [{ label: "履歴リスト", href: "/history" }] },
  { req: "5. その他", detail: "取込と判定のログ、二重取込の防止、読取失敗の通知", where: [{ label: "ログ・通知", href: "/logs" }] },
  { req: "技術要件", detail: "Google Workspace 内で完結（GAS）、OCR 方式の提案と精度・月額コストの比較", where: [{ label: "OCR方式とコスト", href: "/ocr" }] },
];

const SCENARIOS = [
  { tx: "T1", text: "きれいな PDF。すべて一致して自動で OK" },
  { tx: "T2", text: "USD が 2 行（大額・小額）／NTB・RMB・WON の表記ゆれ／インボイスは翌日に別メールで到着" },
  { tx: "T3", text: "スマホ写真。KRW の手書き訂正と PHP の手書き追記 → 人が確定するまで OK にしない" },
  { tx: "T4", text: "EUR の数量が弊社INVOICE と不一致・インボイス合計の誤記 → NG。同じメールの転送は二重取込を防止" },
  { tx: "T5", text: "ぼやけた写真で読取失敗 → 担当者に通知 → 再送メールを自動で取り込んで照合" },
];

function Arch({ icon, title, sub, tone = "white" }: { icon: ReactNode; title: string; sub: string; tone?: "white" | "brand" }) {
  return (
    <div className={cx("flex min-w-0 items-center gap-2.5 rounded-lg px-3 py-2.5 ring-1", tone === "brand" ? "bg-brand-700 text-white ring-brand-700" : "bg-white ring-slate-200")}>
      <span className={cx("flex size-8 shrink-0 items-center justify-center rounded-md", tone === "brand" ? "bg-white/15" : "bg-slate-50 text-brand-600")}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-semibold leading-tight">{title}</span>
        <span className={cx("block text-[11px] leading-snug", tone === "brand" ? "text-brand-100" : "text-slate-500")}>{sub}</span>
      </span>
    </div>
  );
}

function Arrow() {
  return <ArrowRight className="mx-auto size-4 shrink-0 rotate-90 text-slate-300 md:rotate-0" />;
}

export function OverviewView() {
  const hydrated = useHydrated();
  const state = useDemoState();
  const evals = useEvaluations();
  const started = hydrated && state.runs.length > 0;
  const tx = (id: string) => evals.find((e) => e.tx.id === id);

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-10 hidden opacity-[0.13] lg:block">
          <FileSpreadsheet className="size-64" strokeWidth={0.8} />
        </div>
        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/15">
            インターバンク様 ご依頼内容をもとにしたデモ版
          </div>
          <h1 className="mt-4 text-[26px] font-bold leading-snug tracking-tight sm:text-[32px]">
            Gmail に届いた外貨インボイスを、
            <br className="hidden sm:block" />
            自動で読み取り、HKD で照合します。
          </h1>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-brand-100/90">
            輸出した外貨と輸入した外貨が HKD 換算で一致しているかの手作業の確認を、取込から判定・履歴の登録まで自動化します。
            このデモは、実際に操作して流れを確かめられるように、架空の取引先 2 社・取引 5 件のサンプル書類で動いています。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={started ? "/sheet" : "/inbox"}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-white px-5 text-sm font-semibold text-brand-900 shadow-sm transition-colors hover:bg-brand-50"
            >
              {started ? "確認用シートを見る" : "デモを始める（受信メールから）"}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/import"
              className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 transition-colors hover:bg-white/15"
            >
              すぐに取込を実行する
            </Link>
          </div>
        </div>
      </section>

      {/* 流れ */}
      <section className="mt-6 grid gap-3 md:grid-cols-4">
        {FLOW.map((f, i) => (
          <Link key={f.n} href={f.href} className="group relative">
            <Card className="h-full p-5 transition-shadow group-hover:shadow-md">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <f.icon className="size-5" />
                </span>
                <span className="text-[11px] font-bold tracking-wider text-brand-500">STEP {f.n}</span>
              </div>
              <div className="mt-3 text-[15px] font-semibold text-ink">{f.title}</div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600">{f.desc}</p>
              <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-brand-700 opacity-70 group-hover:opacity-100">
                画面を見る
                <ArrowRight className="size-3.5" />
              </div>
            </Card>
            {i < FLOW.length - 1 && (
              <span className="absolute -right-2.5 top-1/2 z-10 hidden size-5 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200 md:flex">
                <ArrowRight className="size-3" />
              </span>
            )}
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* ご依頼内容との対応 */}
        <Card>
          <CardHeader icon={<CircleCheck className="size-5" />} title="ご依頼内容と、このデモで確認できる場所" sub="募集内容の「実現したいこと」をすべて画面で再現しています。" />
          <div className="divide-y divide-slate-100">
            {REQUIREMENTS.map((r) => (
              <div key={r.req} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-ink">{r.req}</div>
                  <div className="text-[12px] leading-relaxed text-slate-500">{r.detail}</div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {r.where.map((w) => (
                    <Link key={w.href} href={w.href} className="rounded-md bg-brand-50 px-2 py-1 text-[11.5px] font-semibold text-brand-700 hover:bg-brand-100">
                      {w.label} →
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* シナリオ */}
        <Card>
          <CardHeader
            icon={<MousePointerClick className="size-5" />}
            title="デモに入っている 5 つの取引"
            sub={started ? "取込済み。各行から確認用シートを開けます。" : "取込を実行すると、それぞれの判定が出ます。"}
          />
          <div className="divide-y divide-slate-100">
            {SCENARIOS.map((s) => {
              const e = tx(s.tx);
              const t = e?.tx;
              return (
                <Link key={s.tx} href={e ? `/sheet#${s.tx}` : "/import"} className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">{s.tx.slice(1)}</span>
                  <div className="min-w-0 flex-1">
                    {t && (
                      <div className="text-[12px] font-semibold text-slate-700">
                        {PARTNERS[t.partner].short}　<span className="font-normal text-slate-500 tnum">{fmtDateJa(t.shipDate)}</span>
                      </div>
                    )}
                    <div className="text-[12.5px] leading-relaxed text-slate-600">{s.text}</div>
                  </div>
                  {e ? <StatusBadge status={e.display} size="sm" /> : <span className="text-[11px] text-slate-400">未取込</span>}
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* 構成 */}
      <Card className="mt-5">
        <CardHeader
          icon={<Bot className="size-5" />}
          title="システムの構成（Google Workspace 内で完結）"
          sub="納品するのは Google スプレッドシートと、その中で動く Google Apps Script（GAS）です。サーバーの用意や月額のシステム利用料はかかりません。"
        />
        <div className="grid grid-cols-1 items-center gap-2 p-5 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
          <Arch icon={<Mail className="size-4" />} title="Gmail" sub="取引先ごとのラベル" />
          <Arrow />
          <Arch icon={<Timer className="size-4" />} title="Apps Script" sub="15分ごとに自動実行" tone="brand" />
          <Arrow />
          <div className="grid gap-2">
            <Arch icon={<FolderOpen className="size-4" />} title="Google ドライブ" sub="添付の原本を保存" />
            <Arch icon={<ScanText className="size-4" />} title="Gemini API" sub="書類の判別と読み取り" />
          </div>
          <Arrow />
          <div className="grid gap-2">
            <Arch icon={<FileSpreadsheet className="size-4" />} title="スプレッドシート" sub="確認用シート・履歴・ログ・設定" />
            <Arch icon={<Bell className="size-4" />} title="Gmail で通知" sub="読取失敗・NG・要確認" />
          </div>
        </div>
      </Card>

      <Card className="mt-5 p-5">
        <div className="flex items-start gap-3">
          <Package className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">実際の納品物</div>
            <div className="mt-2 grid gap-x-6 gap-y-1.5 text-[13px] text-slate-600 sm:grid-cols-2">
              {[
                "GAS のコード一式（コメント付き）と、それを入れたスプレッドシート",
                "設定と操作のマニュアル（エンジニアでない方向け）",
                "サンプル書類で読み取りを確認したテスト結果（OCR 方式の比較つき）",
                "オンラインでの仕様確認・設置サポート、納品後 1 か月の不具合対応",
              ].map((t) => (
                <div key={t} className="flex items-start gap-2">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {t}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              このデモは画面の動きを確かめていただくために Next.js で再現したものです。取引先名・金額・書類はすべて架空です。
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}
