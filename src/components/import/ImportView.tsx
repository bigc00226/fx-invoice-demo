"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  CircleX,
  Clock,
  FileImage,
  FileText,
  FingerprintPattern,
  FolderOpen,
  Languages,
  LoaderCircle,
  MailOpen,
  Play,
  RefreshCw,
  ScanText,
  Send,
  Sheet,
  SkipForward,
  Sparkles,
  TriangleExclamationPoint,
} from "lucide-react";
import { PARTNERS } from "@/lib/data";
import { fmtDateJa, fmtJst, fmtSigned2 } from "@/lib/format";
import { evaluateAll, issueSummary } from "@/lib/reconcile";
import { applyRun, buildEvents, planImport, STAGES, type ImportPlan, type PlanEvent } from "@/lib/run";

/** 処理の流れの見出し（2 行に分ける位置を決めておく） */
const STAGE_LINES: [string, string][] = [
  ["添付を", "取得"],
  ["二重取込", "チェック"],
  ["書類の種類", "を判別"],
  ["OCR", " 読取"],
  ["表記ゆれ・", "日付の補正"],
  ["シートへ", "書込"],
  ["照合・", "判定・通知"],
];
import { dispatch, getState, nowIso, useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import { Button, ButtonLink, Card, CardHeader, Note, PageHeader, Pill, StatusBadge, cx } from "@/components/ui";

const STAGE_ICONS = [MailOpen, FingerprintPattern, Sparkles, ScanText, Languages, Sheet];

interface RunState {
  plan: ImportPlan;
  events: PlanEvent[];
  index: number;
  at: string;
  committed: boolean;
}

/** 取込結果を確定する（状態の更新関数の外で 1 回だけ呼ぶ） */
function finalize(r: RunState): RunState {
  dispatch({ type: "RUN_IMPORT", at: r.at });
  return { ...r, index: r.events.length, committed: true };
}

function delayFor(e: PlanEvent | undefined) {
  if (!e) return 300;
  if (e.stage === 6) return 420;
  if (e.level === "error") return 650;
  if (e.level === "warn") return 420;
  if (e.level === "muted") return 120;
  return 210;
}

export function ImportView() {
  const state = useDemoState();
  const hydrated = useHydrated();
  const evals = useEvaluations();
  const [run, setRun] = useState<RunState | null>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  const pending = useMemo(() => planImport(state), [state]);
  const lastRun = state.runs[state.runs.length - 1];
  const running = run !== null && !run.committed;

  const start = () => {
    const s = getState();
    const plan = planImport(s);
    const at = nowIso();
    const after = evaluateAll(applyRun(s, plan, at));
    setRun({ plan, events: buildEvents(plan, s, after), index: 0, at, committed: false });
  };

  // 1 行ずつログを進める（タイマーの中で状態を更新する）
  useEffect(() => {
    if (!run || run.committed) return;
    const t = window.setTimeout(() => {
      const next = run.index + 1;
      if (next >= run.events.length) setRun(finalize(run));
      else setRun({ ...run, index: next });
    }, delayFor(run.events[run.index]));
    return () => window.clearTimeout(t);
  }, [run]);

  useEffect(() => {
    const el = consoleRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [run?.index]);

  const skip = () => {
    if (run && !run.committed) setRun(finalize(run));
  };

  const receiveResend = () => {
    dispatch({ type: "RECEIVE_RESEND", at: nowIso() });
    start();
  };

  const shown = run ? run.events.slice(0, run.committed ? run.events.length : run.index + 1) : [];
  const t5 = evals.find((e) => e.tx.id === "T5");
  const canResend = hydrated && !state.resendAt && t5?.purchaseFailed && !running;
  const pendingAttachments = pending.items.length;

  return (
    <>
      <PageHeader
        step="STEP 2　OCR でスプレッドシートに書き込む"
        title="自動取込と OCR"
        description={
          <>
            実際の運用では、Google Apps Script の時間主導型トリガーで <b>{state.settings.interval}</b>に自動で動きます。下のボタンは、スプレッドシートの「照合ツール」メニューにある「今すぐ取込」と同じ操作です。
          </>
        }
        actions={
          <>
            {canResend && (
              <Button variant="secondary" size="lg" onClick={receiveResend}>
                <Send className="size-4" />
                再送メールを受信して取込
              </Button>
            )}
            <Button variant="primary" size="lg" onClick={start} disabled={!hydrated || running}>
              {running ? <LoaderCircle className="size-4 animate-spin" /> : pendingAttachments ? <Play className="size-4" /> : <RefreshCw className="size-4" />}
              {running ? "取込中…" : pendingAttachments ? `今すぐ取込（添付 ${pendingAttachments} 件）` : "もう一度取込を実行"}
            </Button>
          </>
        }
      />

      {/* 処理の流れ */}
      <Card className="mb-5 p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {STAGE_LINES.map(([a, b], i) => {
            const Icon = STAGE_ICONS[i] ?? CircleCheck;
            const last = i === STAGE_LINES.length - 1;
            return (
              <div key={a + b} className={cx("flex items-center gap-2.5 rounded-lg px-3 py-2.5", last ? "bg-brand-700 text-white" : "bg-slate-50 text-slate-700")}>
                <span
                  className={cx(
                    "relative flex size-7 shrink-0 items-center justify-center rounded-md",
                    last ? "bg-white/15" : "bg-white text-brand-600 ring-1 ring-slate-200",
                  )}
                >
                  <Icon className="size-4" />
                  <span
                    className={cx(
                      "absolute -left-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full text-[9px] font-bold",
                      last ? "bg-emerald-400 text-emerald-950" : "bg-brand-600 text-white",
                    )}
                  >
                    {i + 1}
                  </span>
                </span>
                <span className="whitespace-nowrap text-[12px] font-semibold leading-tight">
                  {a}
                  <span className="xl:block">{b}</span>
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {!run && hydrated && (
        <IdleView pending={pending} lastRun={lastRun} canResend={!!canResend} onStart={start} onResend={receiveResend} />
      )}

      {run && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_440px]">
          <div className="space-y-5">
            <ProgressBar run={run} onSkip={skip} />
            {run.plan.items.length > 0 && <ItemsBoard run={run} shown={shown} />}
            {run.committed && <ResultSummary run={run} />}
          </div>
          <Card className="flex h-fit max-h-[760px] flex-col overflow-hidden border-slate-800 bg-[#0f1729] xl:sticky xl:top-20">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-slate-300">
              <span className="flex gap-1">
                <i className="size-2.5 rounded-full bg-rose-400/80" />
                <i className="size-2.5 rounded-full bg-amber-400/80" />
                <i className="size-2.5 rounded-full bg-emerald-400/80" />
              </span>
              <span className="ml-1 font-mono">実行ログ（Apps Script）</span>
              <span className="ml-auto font-mono text-slate-500">{fmtJst(run.at, true)}</span>
            </div>
            <div ref={consoleRef} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-3 font-mono text-[11.5px] leading-relaxed">
              {shown.map((e, i) => (
                <div
                  key={i}
                  className={cx(
                    "animate-line-in",
                    e.level === "muted" && "text-slate-500",
                    e.level === "info" && "text-slate-200",
                    e.level === "ok" && "text-emerald-300",
                    e.level === "warn" && "text-amber-300",
                    e.level === "error" && "text-rose-300",
                  )}
                >
                  <span className="mr-2 select-none text-slate-600">{String(i + 1).padStart(2, "0")}</span>
                  {e.text}
                </div>
              ))}
              {!run.committed && <div className="animate-soft-pulse text-slate-500">▍</div>}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function IdleView({
  pending,
  lastRun,
  canResend,
  onStart,
  onResend,
}: {
  pending: ImportPlan;
  lastRun: ReturnType<typeof useDemoState>["runs"][number] | undefined;
  canResend: boolean;
  onStart: () => void;
  onResend: () => void;
}) {
  const evals = useEvaluations();
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Card>
        <CardHeader
          icon={<MailOpen className="size-5" />}
          title={pending.items.length ? `未処理のメール ${pending.emails.length} 件（添付 ${pending.items.length} 件）` : "未処理のメールはありません"}
          sub={pending.items.length ? "「今すぐ取込」を押すと、1 件ずつ読み取って確認用シートに書き込みます。" : "もう一度実行しても、取込済みのメールは二重に取り込みません。"}
        />
        <div className="divide-y divide-slate-100">
          {pending.emails.map((e) => (
            <div key={e.id} className="flex items-center gap-3 px-5 py-3">
              <Pill tone={e.partner === "harbour" ? "brand" : "rose"}>{PARTNERS[e.partner].short}</Pill>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-ink">{e.subject}</div>
                <div className="truncate text-xs text-slate-500">{e.attachments.map((a) => a.fileName).join("、")}</div>
              </div>
              <span className="shrink-0 text-xs text-slate-400 tnum">{e.date || "たった今"}</span>
            </div>
          ))}
          {pending.items.length === 0 && (
            <div className="px-5 py-8 text-center">
              <Button variant="secondary" onClick={onStart}>
                <RefreshCw className="size-4" />
                もう一度取込を実行して、二重取込にならないことを確かめる
              </Button>
            </div>
          )}
        </div>
        {pending.items.length > 0 && (
          <div className="border-t border-slate-100 p-4">
            <Button variant="primary" size="lg" className="w-full" onClick={onStart}>
              <Play className="size-4" />
              今すぐ取込を実行する
            </Button>
          </div>
        )}
      </Card>

      <div className="space-y-4">
        {canResend && (
          <Card className="border-teal-200 bg-teal-50/60 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-900">
              <Send className="size-4" />
              次のシナリオ：取引先が書類を再送してきた
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-teal-900/80">
              読取に失敗した Harbour Exchange 12/08 の買取明細を、取引先が PDF で送り直してきた場面です。届いたメールを自動で取り込み、照合までやり直します。
            </p>
            <Button variant="primary" className="mt-3 w-full" onClick={onResend}>
              再送メールを受信して取込
            </Button>
          </Card>
        )}
        {lastRun && (
          <Card className="p-5">
            <div className="text-xs font-semibold text-slate-500">前回の実行</div>
            <div className="mt-1 text-sm font-semibold text-ink tnum">{fmtJst(lastRun.at)}</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Stat label="取込" value={lastRun.imported} tone="emerald" />
              <Stat label="重複スキップ" value={lastRun.duplicates} tone="slate" />
              <Stat label="読取失敗" value={lastRun.failed} tone="rose" />
            </div>
          </Card>
        )}
        {evals.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 text-xs font-semibold text-slate-500">現在の照合結果</div>
            <div className="space-y-2">
              {evals.map((e) => (
                <Link key={e.tx.id} href={`/sheet#${e.tx.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-slate-50">
                  <span className="min-w-0 flex-1 truncate">
                    {PARTNERS[e.tx.partner].short}　<span className="text-slate-500 tnum">{fmtDateJa(e.tx.shipDate)}</span>
                  </span>
                  <StatusBadge status={e.display} size="sm" />
                </Link>
              ))}
            </div>
          </Card>
        )}
        <Note tone="slate" icon={<FolderOpen className="size-4" />}>
          取り込んだ添付ファイルは Google ドライブの「輸出入書類 / 取引先 / 年月」フォルダに保存し、確認用シートから原本を開けるようにします。
        </Note>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "emerald" | "slate" | "rose" | "amber" | "brand" }) {
  const tones = {
    emerald: "text-emerald-700 bg-emerald-50",
    slate: "text-slate-700 bg-slate-100",
    rose: "text-rose-700 bg-rose-50",
    amber: "text-amber-800 bg-amber-50",
    brand: "text-brand-800 bg-brand-50",
  };
  return (
    <div className={cx("rounded-lg px-2 py-2.5", tones[tone])}>
      <div className="text-xl font-bold tnum">{value}</div>
      <div className="text-[11px] font-medium opacity-80">{label}</div>
    </div>
  );
}

function ProgressBar({ run, onSkip }: { run: RunState; onSkip: () => void }) {
  const pct = run.committed ? 100 : Math.round(((run.index + 1) / run.events.length) * 100);
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        {run.committed ? <CircleCheck className="size-5 text-emerald-600" /> : <LoaderCircle className="size-5 animate-spin text-brand-600" />}
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-ink">{run.committed ? "取込と照合が完了しました" : "メールを確認して、書類を読み取っています…"}</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className={cx("h-full rounded-full transition-[width] duration-300", run.committed ? "bg-emerald-500" : "bg-brand-600")} style={{ width: `${pct}%` }} />
          </div>
        </div>
        {!run.committed && (
          <Button variant="ghost" size="sm" onClick={onSkip}>
            <SkipForward className="size-3.5" />
            結果まで進める
          </Button>
        )}
      </div>
    </Card>
  );
}

function ItemsBoard({ run, shown }: { run: RunState; shown: PlanEvent[] }) {
  const byItem = new Map<number, PlanEvent[]>();
  for (const e of shown) {
    if (e.itemIndex === null) continue;
    byItem.set(e.itemIndex, [...(byItem.get(e.itemIndex) ?? []), e]);
  }
  const current = run.committed ? -1 : (shown[shown.length - 1]?.itemIndex ?? -1);

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] font-semibold text-slate-500">
        <span>添付ファイル</span>
        <span className="hidden gap-[18px] pr-[122px] sm:flex">
          {STAGES.map((s, i) => (
            <span key={s} title={s} className="w-4 text-center">
              {i + 1}
            </span>
          ))}
        </span>
      </div>
      <div className="divide-y divide-slate-100">
        {run.plan.items.map((it, idx) => {
          const evs = byItem.get(idx) ?? [];
          const last = evs[evs.length - 1];
          const reached = last ? last.stage : -1;
          const finished = !!last?.done;
          const Icon = it.att.fileType === "pdf" ? FileText : FileImage;
          const isCurrent = current === idx;
          return (
            <div key={it.att.id} className={cx("flex items-center gap-3 px-4 py-2.5 transition-colors", isCurrent && "bg-brand-50/60")}>
              <Icon className={cx("size-4 shrink-0", it.att.fileType === "pdf" ? "text-rose-500" : "text-sky-500")} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-medium text-ink">{it.att.fileName}</span>
                  <Pill tone={it.doc.partner === "harbour" ? "brand" : "rose"}>{PARTNERS[it.doc.partner].short}</Pill>
                </div>
                <div className="truncate text-[11.5px] text-slate-500">{last ? last.text : "待機中"}</div>
              </div>
              <div className="hidden shrink-0 items-center gap-[18px] sm:flex">
                {STAGES.map((s, si) => {
                  const failedHere = finished && it.outcome !== "import" && si === reached;
                  const skipped = finished && it.outcome !== "import" && si > reached;
                  const done = si < reached || (si === reached && finished && it.outcome === "import");
                  const active = si === reached && !finished;
                  return (
                    <span
                      key={s}
                      title={s}
                      className={cx(
                        "size-4 rounded-full ring-1 ring-inset",
                        done && "bg-emerald-500 ring-emerald-500",
                        active && "animate-soft-pulse bg-brand-500 ring-brand-500",
                        failedHere && (it.outcome === "fail" ? "bg-rose-500 ring-rose-500" : "bg-slate-400 ring-slate-400"),
                        skipped && "bg-slate-100 ring-slate-200",
                        !done && !active && !failedHere && !skipped && "bg-white ring-slate-200",
                      )}
                    />
                  );
                })}
              </div>
              <div className="w-[104px] shrink-0 text-right">
                {finished ? (
                  it.outcome === "import" ? (
                    <Pill tone="emerald">
                      <CircleCheck className="size-3" />
                      取込
                    </Pill>
                  ) : it.outcome === "duplicate" ? (
                    <Pill tone="slate">
                      <TriangleExclamationPoint className="size-3" />
                      重複スキップ
                    </Pill>
                  ) : (
                    <Pill tone="rose">
                      <CircleX className="size-3" />
                      読取失敗
                    </Pill>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="size-3" />
                    {evs.length ? "処理中" : "待機"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ResultSummary({ run }: { run: RunState }) {
  const evals = useEvaluations();
  const state = useDemoState();
  const imported = run.plan.items.filter((i) => i.outcome === "import").length;
  const dupes = run.plan.items.filter((i) => i.outcome === "duplicate").length;
  const failed = run.plan.items.filter((i) => i.outcome === "fail").length;
  const touched = evals.filter((e) => run.plan.touchedTx.includes(e.tx.id));
  const newNotes = state.notifications.filter((n) => n.at === run.at);

  if (run.plan.items.length === 0) {
    return (
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <CircleCheck className="mt-0.5 size-5 text-emerald-600" />
          <div>
            <div className="text-sm font-semibold text-ink">新しい書類はありませんでした</div>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              取込済みのメール {run.plan.skippedProcessed} 件は、メッセージID を記録しているためスキップしました。同じ添付ファイルが別のメールで届いた場合も、ファイルの指紋（ハッシュ）で見分けます。
            </p>
            <div className="mt-3">
              <ButtonLink href="/logs" size="sm">
                取込ログを見る
                <ArrowRight className="size-3.5" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="animate-fade-up overflow-hidden">
      <CardHeader icon={<CircleCheck className="size-5 text-emerald-600" />} title="今回の結果" sub="判定は確認用シートと履歴リストに反映済みです。" />
      <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
        <Stat label="取込" value={imported} tone="emerald" />
        <Stat label="重複スキップ" value={dupes} tone="slate" />
        <Stat label="読取失敗" value={failed} tone="rose" />
        <Stat label="通知を送信" value={newNotes.length} tone="brand" />
      </div>
      <div className="divide-y divide-slate-100 border-t border-slate-100">
        {touched.map((e) => (
          <Link key={e.tx.id} href={`/sheet#${e.tx.id}`} className="group flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
            <StatusBadge status={e.display} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-ink">
                {PARTNERS[e.tx.partner].short}　<span className="font-normal text-slate-500 tnum">{fmtDateJa(e.tx.shipDate)}</span>
              </div>
              <div className="truncate text-xs text-slate-500">
                {e.status === "PENDING" ? e.pendingReason : `差額 ${fmtSigned2(e.diff ?? 0)} HKD${issueSummary(e) ? `・${issueSummary(e)}` : "・すべて一致"}`}
              </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-semibold text-brand-700 opacity-0 transition-opacity group-hover:opacity-100">
              シートを開く
              <ArrowRight className="size-3.5" />
            </span>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 p-4">
        <ButtonLink href={`/sheet#${touched.find((e) => e.display !== "OK")?.tx.id ?? touched[0]?.tx.id ?? ""}`} variant="primary">
          確認用シートを開く
          <ArrowRight className="size-4" />
        </ButtonLink>
        <ButtonLink href="/history">履歴リスト</ButtonLink>
        {newNotes.length > 0 && <ButtonLink href="/logs#notify">送信した通知メール</ButtonLink>}
      </div>
    </Card>
  );
}
