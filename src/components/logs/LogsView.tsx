"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, CircleCheck, CircleX, FingerprintPattern, Inbox, ListChecks, MailExclamationPoint, PenLine, Play, TriangleExclamationPoint } from "lucide-react";
import { PARTNERS, findAttachment, getEmail, getTx } from "@/lib/data";
import { fmtDateJa, fmtJst, fmtSigned2 } from "@/lib/format";
import { statusJa } from "@/lib/run";
import { useDemoState, useHydrated } from "@/lib/store";
import { setHash, useHash } from "@/lib/useHash";
import { ButtonLink, Card, PageHeader, Pill, StatusBadge, cx } from "@/components/ui";

const TABS = [
  { key: "import", label: "取込ログ", icon: Inbox },
  { key: "judge", label: "判定ログ", icon: ListChecks },
  { key: "notify", label: "通知メール", icon: Bell },
  { key: "fix", label: "修正履歴", icon: PenLine },
  { key: "runs", label: "実行の記録", icon: Play },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function txLabel(txId: string) {
  const tx = getTx(txId);
  return tx ? `${PARTNERS[tx.partner].short} ${fmtDateJa(tx.shipDate)}` : txId;
}

export function LogsView() {
  const hydrated = useHydrated();
  const state = useDemoState();
  const hash = useHash();
  const tab: TabKey = (TABS.find((t) => t.key === hash)?.key ?? "import") as TabKey;
  const counts: Record<TabKey, number> = {
    import: state.importLog.length,
    judge: state.judgeLog.length,
    notify: state.notifications.length,
    fix: state.corrections.length,
    runs: state.runs.length,
  };
  if (!hydrated) return null;

  return (
    <>
      <PageHeader
        title="ログ・通知"
        description="取込と判定の記録をすべて残します。同じ書類を二重に取り込まない仕組みと、読み取りに失敗したときの通知もここで確認できます。"
      />

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FingerprintPattern className="size-4 text-brand-600" />
            二重取込を防ぐ仕組み
          </div>
          <ol className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-slate-600">
            <li>
              <b className="text-ink">① メッセージID</b>：処理したメールの ID を記録し、次回からは開きません。
            </li>
            <li>
              <b className="text-ink">② ファイルの指紋（ハッシュ）</b>：転送や再送で同じ添付が別のメールに付いてきても、中身が同じなら取り込みません。
            </li>
            <li>
              <b className="text-ink">③ 処理済みラベル</b>：Gmail 側にも「照合/取込済み」を付け、人が見ても分かるようにします。
            </li>
          </ol>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MailExclamationPoint className="size-4 text-brand-600" />
            通知する場面
          </div>
          <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-slate-600">
            <li className="flex items-center gap-2">
              <Pill tone={state.settings.notifyOn.fail ? "rose" : "slate"}>読取失敗</Pill>画像がぼやけている・書類と判別できない
            </li>
            <li className="flex items-center gap-2">
              <Pill tone={state.settings.notifyOn.NG ? "rose" : "slate"}>NG</Pill>差額が基準を超えた
            </li>
            <li className="flex items-center gap-2">
              <Pill tone={state.settings.notifyOn.REVIEW ? "amber" : "slate"}>要確認</Pill>手書き・数量や合計の不一致など
            </li>
          </ul>
          <div className="mt-2.5 text-xs text-slate-500">
            送信先：<span className="font-mono">{state.settings.notifyTo}</span>（設定で変更）
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FingerprintPattern className="size-4 text-brand-600" />
            取込済みリスト（指紋）
          </div>
          {Object.keys(state.importedHashes).length ? (
            <div className="mt-2.5 max-h-32 space-y-1 overflow-y-auto font-mono text-[11px]">
              {Object.entries(state.importedHashes).map(([hash, attId]) => (
                <div key={hash} className="flex items-center gap-2 text-slate-600">
                  <span className="text-brand-700">{hash.slice(0, 12)}…</span>
                  <span className="truncate">{findAttachment(attId)?.attachment.fileName}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2.5 text-[12.5px] text-slate-500">まだ取り込んだ書類はありません。</p>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setHash(t.key)}
              className={cx(
                "flex shrink-0 items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] font-semibold transition-colors",
                tab === t.key ? "border-brand-600 text-brand-800" : "border-transparent text-slate-500 hover:text-ink",
              )}
            >
              <t.icon className="size-4" />
              {t.label}
              <span className={cx("rounded-full px-1.5 text-[10.5px]", tab === t.key ? "bg-brand-100 text-brand-700" : "bg-slate-100 text-slate-500")}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        {counts[tab] === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="text-sm text-slate-500">まだ記録はありません。</div>
            {state.runs.length === 0 && (
              <ButtonLink href="/import" variant="primary" className="mt-4">
                取込を実行する
              </ButtonLink>
            )}
          </div>
        ) : (
          <>
            {tab === "import" && <ImportLog />}
            {tab === "judge" && <JudgeLog />}
            {tab === "notify" && <Notifications />}
            {tab === "fix" && <Corrections />}
            {tab === "runs" && <Runs />}
          </>
        )}
      </Card>
    </>
  );
}

const TH = "px-3 py-2.5 text-left text-[11.5px] font-semibold text-slate-500";
const TD = "px-3 py-2.5 align-top";

function ImportLog() {
  const state = useDemoState();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-[12.5px]">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={TH}>日時</th>
            <th className={TH}>メール</th>
            <th className={TH}>ファイル</th>
            <th className={TH}>指紋（ハッシュ）</th>
            <th className={TH}>結果</th>
            <th className={TH}>内容</th>
          </tr>
        </thead>
        <tbody>
          {[...state.importLog].reverse().map((l, i) => {
            const e = getEmail(l.emailId);
            const a = findAttachment(l.attachmentId)?.attachment;
            return (
              <tr key={i} className="border-b border-slate-100 last:border-0">
                <td className={cx(TD, "whitespace-nowrap text-slate-500 tnum")}>{fmtJst(l.at, true)}</td>
                <td className={TD}>
                  <div className="max-w-[260px] truncate font-medium text-ink">{e?.subject}</div>
                  <div className="text-[11px] text-slate-400">{e?.from}</div>
                </td>
                <td className={cx(TD, "whitespace-nowrap")}>{a?.fileName}</td>
                <td className={cx(TD, "font-mono text-[11px] text-slate-500")}>{a?.hash.slice(0, 12)}…</td>
                <td className={TD}>
                  {l.outcome === "import" && (
                    <Pill tone="emerald">
                      <CircleCheck className="size-3" />
                      取込
                    </Pill>
                  )}
                  {l.outcome === "duplicate" && (
                    <Pill tone="slate">
                      <TriangleExclamationPoint className="size-3" />
                      重複スキップ
                    </Pill>
                  )}
                  {l.outcome === "fail" && (
                    <Pill tone="rose">
                      <CircleX className="size-3" />
                      読取失敗
                    </Pill>
                  )}
                </td>
                <td className={cx(TD, "text-slate-600")}>{l.detail}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function JudgeLog() {
  const state = useDemoState();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-[12.5px]">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={TH}>日時</th>
            <th className={TH}>取引</th>
            <th className={TH}>きっかけ</th>
            <th className={TH}>判定</th>
            <th className={cx(TH, "text-right")}>差額 HKD</th>
            <th className={TH}>理由</th>
          </tr>
        </thead>
        <tbody>
          {[...state.judgeLog].reverse().map((l, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              <td className={cx(TD, "whitespace-nowrap text-slate-500 tnum")}>{fmtJst(l.at, true)}</td>
              <td className={cx(TD, "whitespace-nowrap")}>
                <Link href={`/sheet#${l.txId}`} className="font-medium text-brand-700 hover:underline">
                  {txLabel(l.txId)}
                </Link>
              </td>
              <td className={cx(TD, "whitespace-nowrap text-slate-600")}>{l.trigger}</td>
              <td className={TD}>
                <StatusBadge status={l.status} size="sm" />
              </td>
              <td className={cx(TD, "text-right tnum")}>{l.diff != null ? fmtSigned2(l.diff) : "—"}</td>
              <td className={cx(TD, "text-slate-600")}>{l.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Notifications() {
  const state = useDemoState();
  const list = [...state.notifications].reverse();
  const [sel, setSel] = useState<string | null>(null);
  const cur = list.find((n) => n.id === sel) ?? list[0];
  return (
    <div className="grid md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <ul className="border-b border-slate-200 md:border-b-0 md:border-r">
        {list.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => setSel(n.id)}
              className={cx("block w-full border-b border-slate-100 px-4 py-3 text-left", cur?.id === n.id ? "bg-brand-50" : "hover:bg-slate-50")}
            >
              <div className="flex items-center gap-2">
                <Pill tone={n.kind === "REVIEW" ? "amber" : "rose"}>{n.kind === "fail" ? "読取失敗" : statusJa(n.kind)}</Pill>
                <span className="ml-auto text-[11px] text-slate-400 tnum">{fmtJst(n.at)}</span>
              </div>
              <div className="mt-1 line-clamp-2 text-[12.5px] font-medium text-ink">{n.subject}</div>
            </button>
          </li>
        ))}
      </ul>
      {cur && (
        <div className="min-w-0 p-5">
          <div className="text-[15px] font-semibold leading-snug text-ink">{cur.subject}</div>
          <div className="mt-2 space-y-0.5 text-xs text-slate-500">
            <div>
              差出人：外貨インボイス照合システム &lt;<span className="font-mono">fx-docs@example.jp</span>&gt;
            </div>
            <div>
              宛先：<span className="font-mono">{cur.to}</span>
            </div>
            <div className="tnum">送信：{fmtJst(cur.at, true)}</div>
          </div>
          <pre className="mt-4 rounded-lg bg-slate-50 p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-slate-800 ring-1 ring-slate-200">{cur.body}</pre>
          {cur.txId && (
            <div className="mt-3">
              <ButtonLink href={`/sheet#${cur.txId}`} size="sm">
                確認用シートを開く
              </ButtonLink>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Corrections() {
  const state = useDemoState();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-[12.5px]">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={TH}>日時</th>
            <th className={TH}>取引</th>
            <th className={TH}>項目</th>
            <th className={TH}>修正前</th>
            <th className={TH}>確定した内容</th>
            <th className={TH}>確認者</th>
          </tr>
        </thead>
        <tbody>
          {[...state.corrections].reverse().map((c, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              <td className={cx(TD, "whitespace-nowrap text-slate-500 tnum")}>{fmtJst(c.at, true)}</td>
              <td className={cx(TD, "whitespace-nowrap")}>{txLabel(c.txId)}</td>
              <td className={TD}>{c.field}</td>
              <td className={cx(TD, "text-slate-500")}>{c.before}</td>
              <td className={cx(TD, "font-semibold text-ink")}>{c.after}</td>
              <td className={cx(TD, "whitespace-nowrap text-teal-700")}>{c.by}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
        修正履歴は、誤読の傾向を読取ルールや辞書に反映するための材料にもなります。
      </p>
    </div>
  );
}

function Runs() {
  const state = useDemoState();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[12.5px]">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={TH}>日時</th>
            <th className={cx(TH, "text-right")}>該当メール</th>
            <th className={cx(TH, "text-right")}>取込済みでスキップ</th>
            <th className={cx(TH, "text-right")}>取込</th>
            <th className={cx(TH, "text-right")}>重複スキップ</th>
            <th className={cx(TH, "text-right")}>読取失敗</th>
          </tr>
        </thead>
        <tbody>
          {[...state.runs].reverse().map((r, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0 tnum">
              <td className={cx(TD, "text-slate-500")}>{fmtJst(r.at, true)}</td>
              <td className={cx(TD, "text-right")}>{r.searched}</td>
              <td className={cx(TD, "text-right text-slate-500")}>{r.skippedProcessed}</td>
              <td className={cx(TD, "text-right font-semibold text-emerald-700")}>{r.imported}</td>
              <td className={cx(TD, "text-right")}>{r.duplicates}</td>
              <td className={cx(TD, "text-right text-rose-700")}>{r.failed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
