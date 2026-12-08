"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Download, ExternalLink, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { PARTNERS } from "@/lib/data";
import { fmt2, fmtDateJa, fmtJst, fmtSigned0, fmtSigned2 } from "@/lib/format";
import { issueSummary, type Display } from "@/lib/reconcile";
import { statusJa } from "@/lib/run";
import { useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import { ButtonLink, Button, Card, PageHeader, StatusBadge, cx } from "@/components/ui";

const FILTERS: { key: "all" | Display; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "OK", label: "OK" },
  { key: "REVIEW", label: "要確認" },
  { key: "NG", label: "NG" },
  { key: "CONFIRMED", label: "確認済み" },
  { key: "PENDING", label: "書類待ち" },
];

export function HistoryView() {
  const hydrated = useHydrated();
  const state = useDemoState();
  const evals = useEvaluations();
  const [filter, setFilter] = useState<"all" | Display>("all");

  const rows = [...evals].sort((a, b) => b.tx.shipDate.localeCompare(a.tx.shipDate));
  const shown = rows.filter((e) => filter === "all" || e.display === filter);
  const counts = (k: "all" | Display) => (k === "all" ? rows.length : rows.filter((e) => e.display === k).length);

  const downloadCsv = () => {
    const head = ["取引先", "出荷日", "輸出HKD合計", "輸入HKD合計", "差額HKD", "差額円", "判定", "検知内容", "確認者", "登録日時", "更新日時"];
    const lines = rows.map((e) => [
      PARTNERS[e.tx.partner].name,
      e.tx.shipDate,
      e.hasPurchase ? e.exportTotal.toFixed(2) : "",
      e.hasInvoice ? e.importTotal.toFixed(2) : "",
      e.diff != null ? e.diff.toFixed(2) : "",
      e.diffJpy != null ? String(e.diffJpy) : "",
      statusJa(e.display),
      e.status === "PENDING" ? (e.pendingReason ?? "") : issueSummary(e),
      e.confirmed?.by ?? "",
      state.txMeta[e.tx.id] ? fmtJst(state.txMeta[e.tx.id].registeredAt) : "",
      state.txMeta[e.tx.id] ? fmtJst(state.txMeta[e.tx.id].updatedAt) : "",
    ]);
    const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "照合履歴.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!hydrated) return null;

  const waiting = rows.filter((e) => e.display === "PENDING").length;

  return (
    <>
      <PageHeader
        step="STEP 4　履歴シートに転記する"
        title="履歴リスト"
        description="判定のたびに 1 取引 1 行で登録します。判定結果・差額（HKD・円）・検知した内容・確認者と、確認用シートへのリンクを残すので、過去の取引をあとから追えます。"
        actions={
          <Button onClick={downloadCsv} disabled={!rows.length}>
            <Download className="size-4" />
            CSV で保存
          </Button>
        }
      />

      {!rows.length ? (
        <Card className="mx-auto max-w-xl p-10 text-center">
          <FileSpreadsheet className="mx-auto size-10 text-slate-300" />
          <div className="mt-3 text-base font-semibold text-ink">まだ履歴はありません</div>
          <p className="mt-1.5 text-sm text-slate-500">取込を実行すると、照合した取引がここに並びます。</p>
          <ButtonLink href="/import" variant="primary" className="mt-5">
            取込を実行する
            <ArrowRight className="size-4" />
          </ButtonLink>
        </Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <SummaryTile label="登録された取引" value={`${rows.length} 件`} />
            <SummaryTile label="OK・確認済み" value={`${rows.filter((e) => e.display === "OK" || e.display === "CONFIRMED").length} 件`} tone="emerald" />
            <SummaryTile label="要確認・NG" value={`${rows.filter((e) => e.display === "REVIEW" || e.display === "NG").length} 件`} tone="amber" />
            <SummaryTile label="書類待ち" value={`${waiting} 件`} />
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-4 py-3">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={cx(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    filter === f.key ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                  )}
                >
                  {f.label}
                  <span className={cx("ml-1.5", filter === f.key ? "text-brand-200" : "text-slate-400")}>{counts(f.key)}</span>
                </button>
              ))}
              <span className="ml-auto text-xs text-slate-400">シート「履歴」（管理ファイル）</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-[13px]">
                <thead>
                  <tr className="whitespace-nowrap border-b border-slate-200 bg-slate-50 text-left text-[11.5px] font-semibold text-slate-500">
                    <th className="px-4 py-2.5">取引先</th>
                    <th className="px-3 py-2.5">出荷日</th>
                    <th className="px-3 py-2.5 text-right">輸出 HKD 合計</th>
                    <th className="px-3 py-2.5 text-right">輸入 HKD 合計</th>
                    <th className="px-3 py-2.5 text-right">差額 HKD</th>
                    <th className="px-3 py-2.5 text-right">差額 円</th>
                    <th className="px-3 py-2.5">判定</th>
                    <th className="px-3 py-2.5">検知した内容</th>
                    <th className="px-3 py-2.5">確認者</th>
                    <th className="px-3 py-2.5">更新日時</th>
                    <th className="px-4 py-2.5 text-right">シート</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((e) => {
                    const meta = state.txMeta[e.tx.id];
                    return (
                      <tr key={e.tx.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">{PARTNERS[e.tx.partner].short}</td>
                        <td className="whitespace-nowrap px-3 py-3 tnum">{fmtDateJa(e.tx.shipDate)}</td>
                        <td className="px-3 py-3 text-right tnum">{e.hasPurchase ? fmt2(e.exportTotal) : <span className="text-slate-300">—</span>}</td>
                        <td className="px-3 py-3 text-right tnum">{e.hasInvoice ? fmt2(e.importTotal) : <span className="text-slate-300">—</span>}</td>
                        <td
                          className={cx(
                            "px-3 py-3 text-right font-semibold tnum",
                            e.baseStatus === "OK" ? "text-emerald-700" : e.baseStatus === "NG" ? "text-rose-700" : e.baseStatus === "REVIEW" ? "text-amber-700" : "text-slate-300",
                          )}
                        >
                          {e.diff != null ? fmtSigned2(e.diff) : "—"}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-600 tnum">{e.diffJpy != null ? fmtSigned0(e.diffJpy) : "—"}</td>
                        <td className="px-3 py-3">
                          <StatusBadge status={e.display} size="sm" />
                        </td>
                        <td className="max-w-[260px] px-3 py-3 text-xs text-slate-600">
                          {e.status === "PENDING" ? e.pendingReason : issueSummary(e) || <span className="text-slate-400">すべて一致</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs">
                          {e.confirmed ? (
                            <span className="inline-flex items-center gap-1 text-teal-700">
                              <ShieldCheck className="size-3.5" />
                              {e.confirmed.by}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500 tnum">{meta ? fmtJst(meta.updatedAt) : "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link href={`/sheet#${e.tx.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                            開く
                            <ExternalLink className="size-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {!shown.length && (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-sm text-slate-400">
                        該当する取引はありません
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="mt-3 text-xs text-slate-500">
            円換算は設定シートのレート（1 HKD ＝ {state.settings.jpyPerHkd} 円）で計算しています。判定基準を変えると、すべての行がその場で再判定されます。
          </p>
        </>
      )}
    </>
  );
}

function SummaryTile({ label, value, tone = "slate" }: { label: string; value: string; tone?: "slate" | "emerald" | "amber" }) {
  return (
    <Card className="px-4 py-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={cx("mt-0.5 text-lg font-bold tnum", tone === "emerald" && "text-emerald-700", tone === "amber" && "text-amber-700", tone === "slate" && "text-ink")}>{value}</div>
    </Card>
  );
}
