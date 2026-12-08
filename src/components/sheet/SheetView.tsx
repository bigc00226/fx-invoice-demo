"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  Copy,
  Expand,
  FileSpreadsheet,
  Info,
  MailPen,
  PenLine,
  Plus,
  RefreshCw,
  ScanText,
  Send,
  ShieldCheck,
  TriangleExclamationPoint,
  CircleX,
  X,
} from "lucide-react";
import { DOCS, PARTNERS, PARTNER_IDS } from "@/lib/data";
import { fmt0, fmt2, fmtDateJa, fmtJst, fmtSigned0, fmtSigned2 } from "@/lib/format";
import { evaluateTx, getDocState, type Evaluation, type Issue } from "@/lib/reconcile";
import { attachmentForDoc, statusJa } from "@/lib/run";
import { dispatch, nowIso, useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import type { Resolution } from "@/lib/types";
import { setHash, useHash } from "@/lib/useHash";
import { Portal } from "@/components/Portal";
import { DocumentImage } from "@/components/docs/Documents";
import { DocumentViewer } from "@/components/docs/DocumentViewer";
import { Button, ButtonLink, Card, Note, PageHeader, Pill, StatusBadge, cx } from "@/components/ui";
import { ConfirmGrid, buildRows, type GridCell, type SourceRef } from "./ConfirmGrid";
import { OurInvoiceSheet } from "./OurInvoiceSheet";

const selectTx = setHash;

function defaultEval(evals: Evaluation[]) {
  return evals.find((e) => e.display === "REVIEW" || e.display === "NG") ?? evals[evals.length - 1];
}

export function SheetView() {
  const hydrated = useHydrated();
  const evals = useEvaluations();
  const hash = useHash();

  if (!hydrated) return null;
  if (!evals.length) {
    return (
      <>
        <PageHeader step="STEP 3　輸出と輸入の HKD を照合する" title="確認用シート" />
        <Card className="mx-auto max-w-xl p-10 text-center">
          <FileSpreadsheet className="mx-auto size-10 text-slate-300" />
          <div className="mt-3 text-base font-semibold text-ink">まだ書類が取り込まれていません</div>
          <p className="mt-1.5 text-sm text-slate-500">取込を実行すると、取引ごとに確認用シートが作られ、照合結果が書き込まれます。</p>
          <ButtonLink href="/import" variant="primary" className="mt-5">
            取込を実行する
            <ArrowRight className="size-4" />
          </ButtonLink>
        </Card>
      </>
    );
  }
  const ev = evals.find((e) => e.tx.id === hash) ?? defaultEval(evals);
  return (
    <>
      <PageHeader
        step="STEP 3　輸出と輸入の HKD を照合する"
        title="確認用シート"
        description="取引ごとに 1 シート。左に輸出（香港側の買取明細と弊社INVOICE の数量）、右に輸入（香港側のインボイス）を並べ、差額から OK／要確認／NG を判定します。セルをクリックすると、その値がどの書類のどこから来たかを表示し、原本の該当行に色を付けます。"
      />
      <SheetBody key={ev.tx.id} ev={ev} evals={evals} />
    </>
  );
}

/* ---------- シート本体 ---------- */

function defaultSource(ev: Evaluation): SourceRef {
  if (ev.unresolvedHand.length) return { panel: "purchase", lineIds: ev.unresolvedHand };
  const q = ev.qty.find((x) => x.diff !== 0);
  if (q) return { panel: "our", code: q.code, lineIds: q.lineIds };
  if (!ev.hasPurchase) return { panel: "invoice" };
  return { panel: "purchase" };
}

const MENUS = ["ファイル", "編集", "表示", "挿入", "表示形式", "データ", "ツール", "拡張機能", "ヘルプ"];

function SheetBody({ ev, evals }: { ev: Evaluation; evals: Evaluation[] }) {
  const state = useDemoState();
  const [sel, setSel] = useState<{ cell: GridCell; address: string } | null>(null);
  const [src, setSrc] = useState<SourceRef>(() => defaultSource(ev));
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewer, setViewer] = useState<{ attId: string; highlight?: string[] } | null>(null);
  const rows = useMemo(() => buildRows(ev, state.settings), [ev, state.settings]);
  const p = PARTNERS[ev.tx.partner];
  const tabs = evals.filter((e) => e.tx.partner === ev.tx.partner);

  const onSelect = (cell: GridCell, address: string) => {
    setSel({ cell, address });
    if (cell.src) setSrc(cell.src);
  };
  const focus = (s: SourceRef) => {
    setSel(null);
    setSrc(s);
  };

  const highlightLines = src.lineIds ?? [];

  return (
    <>
      <Card className="overflow-hidden">
        {/* ファイル名とメニュー（スプレッドシートの見た目） */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 px-4 pb-1 pt-3">
          <FileSpreadsheet className="size-7 shrink-0 text-emerald-600" strokeWidth={1.6} />
          <div className="min-w-0">
            <div className="truncate text-[15px] font-medium text-ink">{p.checkFile}</div>
            <div className="-ml-1.5 flex flex-wrap items-center text-[12.5px] text-slate-600">
              {MENUS.map((m) => (
                <span key={m} className="cursor-default rounded px-1.5 py-0.5 hover:bg-slate-100">
                  {m}
                </span>
              ))}
              <span className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className={cx("flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold text-brand-700", menuOpen ? "bg-brand-100" : "bg-brand-50 hover:bg-brand-100")}
                >
                  照合ツール
                  <ChevronDown className="size-3.5" />
                </button>
                {menuOpen && (
                  <div className="absolute left-0 top-full z-20 mt-1 w-64 animate-fade-up overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl" onMouseLeave={() => setMenuOpen(false)}>
                    <Link href="/import" className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-slate-50">
                      <ScanText className="size-4 text-slate-500" />
                      今すぐ取込（Gmail を確認）
                    </Link>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] hover:bg-slate-50"
                      onClick={() => {
                        dispatch({ type: "REJUDGE", txId: ev.tx.id, at: nowIso() });
                        setMenuOpen(false);
                      }}
                    >
                      <RefreshCw className="size-4 text-slate-500" />
                      このシートを再判定
                    </button>
                    <Link href="/settings" className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-slate-50">
                      <PenLine className="size-4 text-slate-500" />
                      判定基準・辞書を開く
                    </Link>
                    <Link href="/history" className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-slate-50">
                      <FileSpreadsheet className="size-4 text-slate-500" />
                      履歴リストを開く
                    </Link>
                    <div className="mx-3.5 mt-1 border-t border-slate-100 pt-1.5 pb-1 text-[11px] leading-relaxed text-slate-400">
                      GAS でスプレッドシートに追加する独自メニューです
                    </div>
                  </div>
                )}
              </span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
            {PARTNER_IDS.map((pid) => {
              const list = evals.filter((e) => e.tx.partner === pid);
              const active = pid === ev.tx.partner;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={!list.length}
                  onClick={() => list.length && selectTx((defaultEval(list) ?? list[0]).tx.id)}
                  className={cx(
                    "rounded-md px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-40",
                    active ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink",
                  )}
                >
                  {PARTNERS[pid].checkFile}
                </button>
              );
            })}
          </div>
        </div>

        {/* 数式バー */}
        <div className="flex items-stretch border-b border-slate-200 text-[12.5px]">
          <div className="flex w-16 shrink-0 items-center justify-center border-r border-slate-200 font-mono text-slate-600">{sel?.address ?? ""}</div>
          <div className="flex items-center border-r border-slate-200 px-2.5 font-serif italic text-slate-400">fx</div>
          <div className="min-w-0 flex-1 truncate px-3 py-1.5 text-slate-700" title={sel?.cell.f}>
            {sel ? (sel.cell.f ?? (typeof sel.cell.v === "string" ? sel.cell.v : "")) : <span className="text-slate-400">セルをクリックすると、値の出どころ（どの書類の何行目か・計算式）を表示します</span>}
          </div>
        </div>

        <ConfirmGrid rows={rows} selectedKey={sel?.cell.key ?? null} highlightLines={highlightLines} onSelect={onSelect} />

        {/* シートのタブ */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-200 bg-slate-50 px-2 py-1">
          <span className="flex size-7 shrink-0 items-center justify-center text-slate-400">
            <Plus className="size-4" />
          </span>
          {tabs.map((t) => {
            const active = t.tx.id === ev.tx.id;
            return (
              <button
                key={t.tx.id}
                type="button"
                onClick={() => selectTx(t.tx.id)}
                className={cx(
                  "flex shrink-0 items-center gap-1.5 rounded-t-md px-3.5 py-1.5 text-[12.5px] tnum",
                  active ? "bg-white font-semibold text-emerald-800 shadow-[0_-2px_0_inset] shadow-emerald-600" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                <span
                  className={cx(
                    "size-2 rounded-full",
                    t.display === "OK" && "bg-emerald-500",
                    t.display === "REVIEW" && "bg-amber-400",
                    t.display === "NG" && "bg-rose-500",
                    t.display === "PENDING" && "bg-slate-400",
                    t.display === "CONFIRMED" && "bg-teal-500",
                  )}
                />
                {t.tx.ourInvoice.sheetName}
              </button>
            );
          })}
        </div>
      </Card>

      <Legend />

      <div className="mt-5 grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <ResultPanel ev={ev} onFocus={focus} />
        <SourcePanel ev={ev} src={src} setSrc={setSrc} onExpand={(attId, highlight) => setViewer({ attId, highlight })} />
      </div>

      {viewer && <DocumentViewer attachmentId={viewer.attId} highlight={viewer.highlight} onClose={() => setViewer(null)} />}
    </>
  );
}

function Legend() {
  const items = [
    { cls: "bg-[#ffe98a]", label: "合計" },
    { cls: "bg-orange-100", label: "手書き（人の確認が必要）" },
    { cls: "bg-rose-100", label: "不一致" },
    { cls: "bg-[rgba(250,204,21,0.35)]", label: "選んだ行（原本にも色が付きます）" },
  ];
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11.5px] text-slate-500">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <i className={cx("size-3 rounded-sm ring-1 ring-black/5", i.cls)} />
          {i.label}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span className="relative inline-block size-3 rounded-sm bg-white ring-1 ring-black/10">
          <span className="absolute right-0 top-0 size-0 border-l-[6px] border-t-[6px] border-l-transparent border-t-blue-600" />
        </span>
        表記ゆれを補正（NTB→TWD など）
      </span>
      <span className="flex items-center gap-1.5">
        <span className="underline decoration-amber-500 decoration-dotted underline-offset-2">123</span>
        読取信頼度が低め
      </span>
    </div>
  );
}

/* ---------- 判定結果とチェック項目 ---------- */

function IssueRow({ issue, onClick }: { issue: Issue; onClick?: () => void }) {
  const Icon = issue.level === "error" ? CircleX : issue.level === "warn" ? TriangleExclamationPoint : issue.kind === "ok" || issue.kind === "resolved" ? CircleCheck : Info;
  const color =
    issue.level === "error" ? "text-rose-600" : issue.level === "warn" ? "text-amber-600" : issue.kind === "ok" || issue.kind === "resolved" ? "text-emerald-600" : "text-brand-500";
  const clickable = !!onClick;
  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={onClick}
      className={cx("flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left", clickable ? "hover:bg-slate-50" : "cursor-default")}
    >
      <Icon className={cx("mt-0.5 size-4 shrink-0", color)} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-snug text-ink">{issue.title}</span>
        {issue.detail && <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{issue.detail}</span>}
      </span>
      {clickable && <span className="mt-0.5 shrink-0 text-[11px] font-medium text-brand-600">原本で見る</span>}
    </button>
  );
}

function ResultPanel({ ev, onFocus }: { ev: Evaluation; onFocus: (s: SourceRef) => void }) {
  const state = useDemoState();
  const s = state.settings;
  const attention = ev.issues.filter((i) => i.level !== "info");
  const auto = ev.issues.filter((i) => i.level === "info");
  const issueFocus = (i: Issue) => {
    if (!i.lineIds?.length) return undefined;
    const isImport = ev.importLines.some((l) => i.lineIds?.includes(l.id));
    if (i.kind === "qty") {
      const q = ev.qty.find((x) => x.lineIds.some((id) => i.lineIds?.includes(id)));
      return () => onFocus({ panel: "our", code: q?.code, lineIds: i.lineIds });
    }
    return () => onFocus({ panel: isImport ? "invoice" : "purchase", lineIds: i.lineIds });
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4">
        <StatusBadge status={ev.display} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-ink">
            <span className="whitespace-nowrap">{PARTNERS[ev.tx.partner].short}</span>{" "}
            <span className="whitespace-nowrap">
              <span className="tnum">{fmtDateJa(ev.tx.shipDate)}</span> の照合結果
            </span>
          </div>
          <div className="text-xs text-slate-500">
            {ev.status === "PENDING" ? ev.pendingReason : `輸出 ${fmt2(ev.exportTotal)} − 輸入 ${fmt2(ev.importTotal)} HKD`}
          </div>
        </div>
        {ev.diff != null && (
          <div className="text-right">
            <div
              className={cx(
                "text-xl font-bold tnum",
                ev.baseStatus === "OK" ? "text-emerald-700" : ev.baseStatus === "NG" ? "text-rose-700" : "text-amber-700",
              )}
            >
              {fmtSigned2(ev.diff)} <span className="text-xs font-semibold">HKD</span>
            </div>
            <div className="text-xs text-slate-500 tnum">{fmtSigned0(ev.diffJpy ?? 0)} 円</div>
          </div>
        )}
      </div>

      {ev.diff != null && ev.residual != null && (
        <div className="border-b border-slate-100 px-5 py-3.5">
          <div className="mb-2 text-xs font-semibold text-slate-600">差額の内訳</div>
          <div className="grid grid-cols-2 gap-2 text-[13px]">
            <div className="rounded-lg bg-rose-50 px-3 py-2">
              <div className="text-[11px] text-rose-700/80">数量の差によるもの</div>
              <div className="font-bold text-rose-700 tnum">{fmtSigned2(ev.qtyEffect)} HKD</div>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <div className="text-[11px] text-slate-500">レート・端数など</div>
              <div className="font-bold text-ink tnum">{fmtSigned2(ev.residual)} HKD</div>
            </div>
          </div>
        </div>
      )}

      <div className="px-2 py-2">
        {attention.length > 0 && (
          <>
            <div className="px-3 pb-1 pt-2 text-xs font-semibold text-slate-600">確認が必要な点</div>
            {attention.map((i, idx) => (
              <IssueRow key={idx} issue={i} onClick={issueFocus(i)} />
            ))}
          </>
        )}
        {auto.length > 0 && (
          <>
            <div className="px-3 pb-1 pt-3 text-xs font-semibold text-slate-600">自動で確かめた点</div>
            {auto.map((i, idx) => (
              <IssueRow key={idx} issue={i} onClick={issueFocus(i)} />
            ))}
          </>
        )}
        <div className="px-3 pb-2 pt-3">
          <div className="grid grid-cols-2 gap-1.5 text-[11.5px] sm:grid-cols-4">
            {[
              { label: "行の検算", ok: [...ev.exportLines, ...ev.importLines].every((l) => l.rowOk || l.excluded) },
              { label: "合計の検算", ok: ev.exportStatedOk && ev.importStatedOk },
              { label: "数量の照合", ok: ev.hasPurchase && ev.qty.every((q) => q.diff === 0) },
              { label: `HKD 差額 ±${fmt0(s.okMax)}`, ok: ev.baseStatus === "OK" },
            ].map((c) => (
              <div key={c.label} className={cx("flex items-center gap-1.5 rounded-md px-2 py-1.5", c.ok ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>
                {c.ok ? <CircleCheck className="size-3.5 text-emerald-600" /> : <TriangleExclamationPoint className="size-3.5 text-amber-600" />}
                {c.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 p-4">
        <ActionArea ev={ev} onFocus={onFocus} />
      </div>
    </Card>
  );
}

/* ---------- 人の確認 ---------- */

function ActionArea({ ev, onFocus }: { ev: Evaluation; onFocus: (s: SourceRef) => void }) {
  if (ev.status === "PENDING") {
    return (
      <div className="space-y-3">
        <Note tone="amber" icon={<TriangleExclamationPoint className="size-4" />}>
          {ev.purchaseFailed ? (
            <>
              買取明細の写真がぼやけていて読み取れませんでした。担当者に通知メールを送っています。取引先から再送されたメールは次回の自動取込で読み込み、照合までやり直します。
            </>
          ) : (
            <>書類がそろうまで判定を保留します。届いた時点で自動的に照合します。</>
          )}
        </Note>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/logs#notify" size="sm">
            送信した通知を見る
          </ButtonLink>
          {ev.purchaseFailed && (
            <ButtonLink href="/import" size="sm" variant="primary">
              <Send className="size-3.5" />
              再送メールを受信させる
            </ButtonLink>
          )}
        </div>
      </div>
    );
  }
  if (ev.unresolvedHand.length) return <HandReview ev={ev} onFocus={onFocus} />;
  if (ev.display === "CONFIRMED" || (ev.confirmed && ev.status === "OK")) {
    return (
      <div className="flex items-start gap-2.5 text-[13px] text-teal-800">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-600" />
        <div>
          <b>{ev.confirmed?.by}</b> が {ev.confirmed ? fmtJst(ev.confirmed.at) : ""} に確認しました。
          {ev.confirmed?.comment && <div className="mt-0.5 text-teal-700/80">「{ev.confirmed.comment}」</div>}
          <div className="mt-1 text-xs text-teal-700/70">確認の記録は履歴リストとログに残ります。</div>
        </div>
      </div>
    );
  }
  if (ev.status === "REVIEW") return <ConfirmBox ev={ev} />;
  if (ev.status === "NG") return <InquiryBox ev={ev} />;
  return (
    <div className="flex items-start gap-2.5 text-[13px] text-emerald-800">
      <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
      <div>
        すべての照合項目が一致しました。人の作業は不要です。
        <div className="mt-0.5 text-xs text-emerald-700/70">履歴リストに OK として登録済みです。</div>
      </div>
    </div>
  );
}

function HandReview({ ev, onFocus }: { ev: Evaluation; onFocus: (s: SourceRef) => void }) {
  const state = useDemoState();
  const [choices, setChoices] = useState<Record<string, Resolution>>({});
  const tx = ev.tx;
  const ours = new Map(tx.ourInvoice.rows.map((r) => [r.code, Object.entries(r.counts).reduce((s, [d, n]) => s + Number(d) * n, 0)]));
  const preview = useMemo(
    () => evaluateTx(tx, { ...state, resolutions: { ...state.resolutions, ...choices } }, getDocState(state)),
    [tx, state, choices],
  );
  const allChosen = ev.handLines.every((l) => choices[l.id]);
  const set = (id: string, r: Resolution) => setChoices((c) => ({ ...c, [id]: r }));

  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <PenLine className="size-4 text-orange-600" />
        手書きの部分を確認してください（{ev.handLines.length} か所）
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        手書きは読み間違いの可能性があるため、人が原本と見比べて確定するまで OK にしません。選んだ内容は修正履歴に残ります。
      </p>
      <div className="mt-3 space-y-2.5">
        {ev.handLines.map((l) => {
          const code = l.code ?? l.raw;
          const our = ours.get(l.code ?? "");
          const c = choices[l.id];
          const orig = DOCS[tx.purchaseDocId].lines.find((x) => x.id === l.id);
          return (
            <div key={l.id} className="rounded-lg border border-orange-200 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-ink">
                  {l.hand?.kind === "correction" ? `${code} の外貨額が手書きで訂正されています` : `${code} の行が手書きで追加されています`}
                </div>
                <button type="button" className="shrink-0 text-[11px] font-medium text-brand-600 hover:underline" onClick={() => onFocus({ panel: "purchase", lineIds: [l.id] })}>
                  原本で見る
                </button>
              </div>
              {l.hand?.kind === "correction" && orig?.hand ? (
                <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[12px]">
                  <div className="rounded-md bg-slate-50 px-2 py-1.5">
                    <div className="text-[10.5px] text-slate-500">印字（取消線あり）</div>
                    <div className="font-semibold text-slate-500 line-through tnum">{fmt0(orig.hand.printedAmount ?? 0)}</div>
                  </div>
                  <div className="rounded-md bg-orange-50 px-2 py-1.5">
                    <div className="text-[10.5px] text-orange-700">手書き（信頼度 {Math.round(l.conf * 100)}%）</div>
                    <div className="font-semibold text-orange-800 tnum">{fmt0(orig.amount)}</div>
                  </div>
                  <div className="rounded-md bg-emerald-50 px-2 py-1.5">
                    <div className="text-[10.5px] text-emerald-700">弊社INVOICE</div>
                    <div className="font-semibold text-emerald-800 tnum">{our != null ? fmt0(our) : "記載なし"}</div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 text-center text-[12px]">
                  <div className="rounded-md bg-orange-50 px-2 py-1.5">
                    <div className="text-[10.5px] text-orange-700">手書きの行（信頼度 {Math.round(l.conf * 100)}%）</div>
                    <div className="font-semibold text-orange-800 tnum">
                      {fmt0(l.amount)} × {l.rate} ＝ {fmt2(l.hkd)}
                    </div>
                  </div>
                  <div className="rounded-md bg-emerald-50 px-2 py-1.5">
                    <div className="text-[10.5px] text-emerald-700">弊社INVOICE の {code}</div>
                    <div className="font-semibold text-emerald-800 tnum">{our != null ? fmt0(our) : "記載なし"}</div>
                  </div>
                </div>
              )}
              {our != null && our === (orig?.amount ?? -1) && (
                <div className="mt-1.5 text-[11px] text-emerald-700">手書きの値は弊社INVOICE の数量と一致しています</div>
              )}
              <div className="mt-2.5 flex gap-2">
                {(l.hand?.kind === "correction"
                  ? [
                      { r: "hand" as const, label: "手書きを採用" },
                      { r: "printed" as const, label: "印字を採用" },
                    ]
                  : [
                      { r: "include" as const, label: "この行を含める" },
                      { r: "exclude" as const, label: "除外する" },
                    ]
                ).map((o) => (
                  <button
                    key={o.r}
                    type="button"
                    onClick={() => set(l.id, o.r)}
                    className={cx(
                      "flex-1 rounded-md px-2 py-1.5 text-[12.5px] font-semibold ring-1 ring-inset transition-colors",
                      c === o.r ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
        {ev.altPrinted && (
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-[10.5px] text-slate-500">参考：印字の値だけで計算すると</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-semibold tnum">{fmtSigned2(ev.altPrinted.diff)} HKD</span>
              <StatusBadge status={ev.altPrinted.status} size="sm" />
            </div>
          </div>
        )}
        {preview && preview.diff != null && (
          <div className={cx("rounded-lg border px-3 py-2", allChosen ? "border-brand-300 bg-brand-50" : "border-slate-200 bg-white")}>
            <div className="text-[10.5px] text-slate-500">{allChosen ? "この選択で確定すると" : "選択中の内容で計算すると"}</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-semibold tnum">{fmtSigned2(preview.diff)} HKD</span>
              <StatusBadge status={allChosen ? preview.status : "REVIEW"} size="sm" />
            </div>
          </div>
        )}
      </div>

      <Button
        variant="primary"
        className="mt-3 w-full"
        disabled={!allChosen}
        onClick={() => dispatch({ type: "RESOLVE", txId: tx.id, choices, at: nowIso() })}
      >
        <ShieldCheck className="size-4" />
        {allChosen ? `この内容で確定して再判定（確認者：${state.settings.staffName}）` : "すべての項目を選ぶと確定できます"}
      </Button>
    </div>
  );
}

function ConfirmBox({ ev }: { ev: Evaluation }) {
  const state = useDemoState();
  const [comment, setComment] = useState("");
  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <TriangleExclamationPoint className="size-4 text-amber-600" />
        内容を確認して「確認済み」にできます
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        差額の理由が分かっている場合（端数・レートの丸めなど）は、コメントを残して確認済みにします。設定で判定基準を変えることもできます。
      </p>
      <input
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="例：端数処理の差。取引先に確認済み"
        className="mt-2.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
      />
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Button variant="success" onClick={() => dispatch({ type: "CONFIRM", txId: ev.tx.id, comment: comment.trim(), at: nowIso() })}>
          <ShieldCheck className="size-4" />
          確認済みにする（{state.settings.staffName}）
        </Button>
        <ButtonLink href="/settings">判定基準を見直す</ButtonLink>
      </div>
    </div>
  );
}

function inquiryText(ev: Evaluation): string {
  const p = PARTNERS[ev.tx.partner];
  const pDoc = DOCS[ev.tx.purchaseDocId];
  const iDoc = DOCS[ev.tx.invoiceDocId];
  const d = new Date(`${ev.tx.shipDate}T00:00:00Z`);
  const dateEn = `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const points: string[] = [];
  for (const q of ev.qty) {
    if (q.diff === 0 || q.code == null) continue;
    points.push(
      `${q.label} quantity: our invoice shows ${q.label} ${q.ours == null ? "nil" : fmt0(q.ours)}, while your purchase note ${pDoc.docNo} shows ${q.label} ${fmt0(q.theirs)} (difference ${q.label} ${fmt0(Math.abs(q.diff))}).`,
    );
  }
  if (!ev.importStatedOk && ev.importStated != null) {
    points.push(`Invoice total: the total stated on invoice ${iDoc.docNo} (HK$ ${fmt2(ev.importStated)}) does not match the sum of its lines (HK$ ${fmt2(ev.importTotal)}).`);
  }
  if (!ev.exportStatedOk && ev.exportStated != null) {
    points.push(`Purchase note total: the stated total (HK$ ${fmt2(ev.exportStated)}) does not match the sum of its lines (HK$ ${fmt2(ev.exportTotal)}).`);
  }
  return [
    `Subject: Query on shipment of ${dateEn} (Our ref: ${ev.tx.ourInvoice.invoiceNo})`,
    "",
    `Dear ${p.short} team,`,
    "",
    `Thank you for your purchase note ${pDoc.docNo} and invoice ${iDoc.docNo}.`,
    `When reconciling them with our shipping invoice ${ev.tx.ourInvoice.invoiceNo}, we found the following:`,
    "",
    ...points.map((t, i) => `${i + 1}. ${t}`),
    "",
    `As a result, the HKD totals differ by HK$ ${fmt2(Math.abs(ev.diff ?? 0))}.`,
    "Could you kindly check the above and send us corrected documents if necessary?",
    "",
    "Best regards,",
    "Interbank, Inc.",
  ].join("\n");
}

function InquiryBox({ ev }: { ev: Evaluation }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = inquiryText(ev);
  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <CircleX className="size-4 text-rose-600" />
        NG：取引先への確認が必要です
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        不一致の内容から、取引先に送る英文の確認メールの下書きを作れます（送信は担当者が内容を確かめてから行います）。
      </p>
      <Button variant="primary" className="mt-3" onClick={() => setOpen(true)}>
        <MailPen className="size-4" />
        確認メールの下書きを作る
      </Button>
      {open && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-2xl animate-fade-up overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <MailPen className="size-4 text-brand-600" />
                確認メールの下書き（{PARTNERS[ev.tx.partner].sender} 宛）
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="閉じる">
                <X className="size-5" />
              </button>
            </div>
            <pre className="max-h-[60vh] overflow-auto bg-slate-50 px-5 py-4 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-slate-800">{text}</pre>
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-5 py-3">
              <span className="text-xs text-slate-500">実際のシステムでは Gmail の下書きとして保存します</span>
              <Button
                variant="primary"
                onClick={() => {
                  void navigator.clipboard?.writeText(text);
                  setCopied(true);
                }}
              >
                <Copy className="size-4" />
                {copied ? "コピーしました" : "本文をコピー"}
              </Button>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}

/* ---------- 原本 ---------- */

function SourcePanel({
  ev,
  src,
  setSrc,
  onExpand,
}: {
  ev: Evaluation;
  src: SourceRef;
  setSrc: (s: SourceRef) => void;
  onExpand: (attId: string, highlight?: string[]) => void;
}) {
  const state = useDemoState();
  const pAtt = attachmentForDoc(ev.tx.purchaseDocId, state);
  const iAtt = attachmentForDoc(ev.tx.invoiceDocId, state);
  const tabs = [
    { key: "purchase" as const, label: "買取明細（原本）", sub: pAtt ? pAtt.fileName : "未着" },
    { key: "invoice" as const, label: "インボイス（原本）", sub: iAtt ? iAtt.fileName : "未着" },
    { key: "our" as const, label: "弊社INVOICE", sub: "輸出入スプシ" },
  ];
  const att = src.panel === "purchase" ? pAtt : src.panel === "invoice" ? iAtt : undefined;

  return (
    <Card className="flex flex-col overflow-hidden xl:sticky xl:top-20">
      <div className="flex items-stretch border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSrc({ panel: t.key, lineIds: src.lineIds, code: src.code })}
            className={cx(
              "min-w-0 flex-1 border-b-2 px-3 py-2.5 text-left transition-colors",
              src.panel === t.key ? "border-brand-600 bg-brand-50/40" : "border-transparent hover:bg-slate-50",
            )}
          >
            <div className={cx("truncate text-[12.5px] font-semibold", src.panel === t.key ? "text-brand-800" : "text-slate-600")}>{t.label}</div>
            <div className="truncate text-[11px] text-slate-400">{t.sub}</div>
          </button>
        ))}
      </div>
      <div className="relative max-h-[720px] flex-1 overflow-auto bg-slate-200/60 p-4 xl:max-h-[calc(100vh-11rem)]">
        {src.panel === "our" ? (
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-600">
              <FileSpreadsheet className="size-4 text-emerald-600" />
              {PARTNERS[ev.tx.partner].exportFile} ／ シート「{ev.tx.ourInvoice.sheetName}」
              <Pill tone="emerald">OCR 不要</Pill>
            </div>
            <OurInvoiceSheet tx={ev.tx} highlightCode={src.code} compact />
            <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
              弊社INVOICE は輸出入スプシの数字を直接読み込むため、読み間違いが起きません。照合の基準になる数量の信頼性を確保できます。
            </p>
          </div>
        ) : att ? (
          <>
            <DocumentImage docId={att.docId} quality={att.quality} highlight={src.lineIds} zoom={0.8} />
            <Button size="sm" className="absolute right-6 top-6 shadow" onClick={() => onExpand(att.id, src.lineIds)}>
              <Expand className="size-3.5" />
              大きく表示
            </Button>
            {att.quality === "blurry" && (
              <div className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200">
                この写真は読取信頼度が基準未満のため、数値をシートに書き込んでいません。
              </div>
            )}
          </>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center text-center text-sm text-slate-500">
            <FileSpreadsheet className="mb-2 size-8 text-slate-300" />
            この書類はまだ届いていません
          </div>
        )}
      </div>
      <div className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
        {src.lineIds?.length ? "黄色の行が、選んだセル・項目の読取元です。" : "シートのセルや「原本で見る」を押すと、該当する行に色が付きます。"}
        <span className="ml-1">判定：{statusJa(ev.display)}</span>
      </div>
    </Card>
  );
}
