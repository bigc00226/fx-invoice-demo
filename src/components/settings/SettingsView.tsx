"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Bell, Building2, Calculator, Languages, Plus, RotateCcw, Scale, ScanText, Timer, Trash, Users } from "lucide-react";
import { CURRENCIES, KNOWN_CODES } from "@/lib/currency";
import { PARTNERS, PARTNER_IDS } from "@/lib/data";
import { fmt0, fmtDateJa, fmtSigned2 } from "@/lib/format";
import { dispatch, useDemoState, useEvaluations, useHydrated } from "@/lib/store";
import type { Settings } from "@/lib/types";
import { Button, Card, CardHeader, Note, PageHeader, Pill, StatusBadge, cx } from "@/components/ui";

function NumField({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  suffix?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-[12.5px] font-semibold text-slate-700">{label}</span>
      <span className="mt-1 flex items-center gap-2">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          step={step}
          min={min}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v >= min) onChange(v);
          }}
          className="h-9 w-32 rounded-md border border-slate-300 bg-white px-3 text-right text-[13px] tnum outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
        />
        {suffix && <span className="text-[12.5px] text-slate-500">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-[11.5px] leading-relaxed text-slate-500">{hint}</span>}
    </label>
  );
}

export function SettingsView() {
  const hydrated = useHydrated();
  const state = useDemoState();
  const evals = useEvaluations();
  const s = state.settings;
  const set = (patch: Partial<Settings>) => dispatch({ type: "SETTINGS", patch });
  const [raw, setRaw] = useState("");
  const [code, setCode] = useState("TWD");
  if (!hydrated) return null;

  const judged = evals.filter((e) => e.status !== "PENDING");

  return (
    <>
      <PageHeader
        title="設定・表記ゆれ辞書"
        description="実際のシステムでは、スプレッドシートの「設定」シートと「辞書」シートのセルに入力するだけで変えられます。プログラムを触る必要はありません。ここで値を変えると、すべての取引がその場で再判定されます。"
        actions={
          <Button onClick={() => dispatch({ type: "RESET_SETTINGS" })}>
            <RotateCcw className="size-4" />
            初期値に戻す
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Card>
            <CardHeader icon={<Scale className="size-5" />} title="判定基準（HKD の差額）" sub="輸出 HKD 合計 − 輸入 HKD 合計 の絶対値で判定します。" />
            <div className="p-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <NumField label="OK とする差額" value={s.okMax} step={10} suffix="HKD 以内" onChange={(v) => set({ okMax: Math.min(v, s.reviewMax) })} />
                <NumField label="要確認とする差額" value={s.reviewMax} step={50} suffix="HKD 以内（超えると NG）" onChange={(v) => set({ reviewMax: Math.max(v, s.okMax) })} />
              </div>
              <div className="mt-5">
                <div className="relative h-3 overflow-hidden rounded-full bg-rose-200">
                  <div className="absolute inset-y-0 left-0 bg-amber-300" style={{ width: `${Math.min(100, (s.reviewMax / Math.max(s.reviewMax * 1.4, 1)) * 100)}%` }} />
                  <div className="absolute inset-y-0 left-0 bg-emerald-400" style={{ width: `${Math.min(100, (s.okMax / Math.max(s.reviewMax * 1.4, 1)) * 100)}%` }} />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-slate-500 tnum">
                  <span>0</span>
                  <span className="text-emerald-700">OK ±{fmt0(s.okMax)}</span>
                  <span className="text-amber-700">要確認 ±{fmt0(s.reviewMax)}</span>
                  <span className="text-rose-700">NG</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { ok: 50, rv: 500, label: "標準（50 / 500）" },
                  { ok: 150, rv: 1000, label: "ゆるめ（150 / 1,000）" },
                  { ok: 10, rv: 100, label: "厳しめ（10 / 100）" },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => set({ okMax: p.ok, reviewMax: p.rv })}
                    className={cx(
                      "rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
                      s.okMax === p.ok && s.reviewMax === p.rv ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="mt-4" />
              <Note tone="slate">
                差額のほかに、<b>手書きの部分・数量の不一致・合計の不一致・未登録の通貨表記・行の検算ずれ</b>
                があれば、差額が小さくても「要確認」にします（誤読で OK になるのを防ぐため）。
              </Note>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Calculator className="size-5" />} title="検算・読取・円換算" />
            <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
              <NumField label="行の検算の許容差" value={s.rowTolerance} step={0.5} suffix="HKD" hint="外貨額 × レート と HKD額 の差がこれ以内なら一致とみなします（端数対策）。" onChange={(v) => set({ rowTolerance: v })} />
              <NumField label="円換算レート" value={s.jpyPerHkd} step={0.01} suffix="円 ／ 1 HKD" hint="履歴リストの「差額 円」の計算に使います。" onChange={(v) => set({ jpyPerHkd: v })} />
              <NumField
                label="読取信頼度の注意ライン"
                value={Math.round(s.lowConf * 100)}
                step={5}
                suffix="% 未満は要確認"
                onChange={(v) => set({ lowConf: Math.min(100, v) / 100 })}
              />
              <NumField
                label="読取失敗とみなすライン"
                value={Math.round(s.failConf * 100)}
                step={5}
                suffix="% 未満は失敗・通知"
                hint="次回の取込から反映します。"
                onChange={(v) => set({ failConf: Math.min(100, v) / 100 })}
              />
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Languages className="size-5" />} title="表記ゆれ辞書" sub="書類に書かれた通貨の表記を、通貨コードに直すための一覧です。新しい表記が出てきたら 1 行足すだけで対応できます。" />
            <div className="p-5">
              <div className="flex flex-wrap items-end gap-2">
                <label className="block">
                  <span className="text-[11.5px] font-semibold text-slate-600">書類の表記</span>
                  <input
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder="例：NTD"
                    className="mt-1 block h-9 w-40 rounded-md border border-slate-300 px-3 text-[13px] uppercase outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </label>
                <label className="block">
                  <span className="text-[11.5px] font-semibold text-slate-600">通貨コード</span>
                  <select value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 block h-9 rounded-md border border-slate-300 bg-white px-2 text-[13px]">
                    {[...KNOWN_CODES].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  variant="primary"
                  disabled={!raw.trim()}
                  onClick={() => {
                    dispatch({ type: "DICT_ADD", raw, code });
                    setRaw("");
                  }}
                >
                  <Plus className="size-4" />
                  追加
                </Button>
              </div>
              <div className="mt-4 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {s.dictionary.map((d) => (
                  <div key={d.raw} className="group flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-[12.5px]">
                    <span className="min-w-0 flex-1 truncate font-mono text-slate-700">{d.raw}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-semibold text-ink">{d.code}</span>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "DICT_REMOVE", raw: d.raw })}
                      className="rounded p-0.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`${d.raw} を削除`}
                      title="削除"
                    >
                      <Trash className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4" />
              <Note tone="amber">
                試しに <b className="font-mono">NTB</b> を削除してみてください。Harbour Exchange の取引が「未登録の通貨表記」で要確認になり、もう一度追加すると元に戻ります。
              </Note>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Building2 className="size-5" />} title="取引先" sub="取引先が増えたら、この表に 1 行足して Gmail のラベルを作るだけで対象になります。" />
            <div className="divide-y divide-slate-100">
              {PARTNER_IDS.map((pid) => {
                const p = PARTNERS[pid];
                const rows: [string, ReactNode][] = [
                  ["Gmail ラベル", p.label],
                  ["差出人", <span key="s" className="font-mono text-[11.5px]">{p.sender}</span>],
                  ["日付の書き方", p.dateFormat],
                  ["書式の特徴", p.formatNote],
                  ["輸出入スプシ", p.exportFile],
                  ["確認用ファイル", p.checkFile],
                ];
                return (
                  <div key={pid} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{p.name}</span>
                      {p.nameZh && <span className="font-cjk text-[11.5px] text-slate-500">{p.nameZh}</span>}
                      <Pill tone="brand">書式{p.format}</Pill>
                    </div>
                    <dl className="mt-2.5 grid gap-x-6 gap-y-1.5 text-[12.5px] sm:grid-cols-2">
                      {rows.map(([k, v]) => (
                        <div key={k} className="flex gap-3">
                          <dt className="w-24 shrink-0 text-[11.5px] text-slate-500">{k}</dt>
                          <dd className="min-w-0 text-slate-700">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader icon={<Scale className="size-5" />} title="この設定での判定" sub="値を変えると、その場で再計算されます。" />
            <div className="divide-y divide-slate-100">
              {evals.length === 0 && <div className="px-5 py-6 text-center text-sm text-slate-400">取込を実行すると、ここに結果が出ます</div>}
              {evals.map((e) => (
                <Link key={e.tx.id} href={`/sheet#${e.tx.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-ink">
                      {PARTNERS[e.tx.partner].short} <span className="text-slate-500 tnum">{fmtDateJa(e.tx.shipDate)}</span>
                    </div>
                    <div className="text-[11.5px] text-slate-500 tnum">{e.diff != null ? `差額 ${fmtSigned2(e.diff)} HKD` : e.pendingReason}</div>
                  </div>
                  <StatusBadge status={e.display} size="sm" />
                </Link>
              ))}
            </div>
            {judged.length > 0 && (
              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 p-4 text-center">
                {(["OK", "REVIEW", "NG"] as const).map((k) => (
                  <div key={k} className={cx("rounded-lg py-2", k === "OK" ? "bg-emerald-50 text-emerald-700" : k === "REVIEW" ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-700")}>
                    <div className="text-lg font-bold tnum">{judged.filter((e) => (k === "REVIEW" ? e.status === "REVIEW" : e.status === k)).length}</div>
                    <div className="text-[11px] font-medium">{k === "REVIEW" ? "要確認" : k}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader icon={<Bell className="size-5" />} title="通知" />
            <div className="space-y-4 p-5">
              <label className="block">
                <span className="text-[12.5px] font-semibold text-slate-700">通知の送信先</span>
                <input
                  value={s.notifyTo}
                  onChange={(e) => set({ notifyTo: e.target.value })}
                  className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-[12.5px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </label>
              <div>
                <span className="text-[12.5px] font-semibold text-slate-700">通知する場面</span>
                <div className="mt-1.5 space-y-1.5">
                  {(
                    [
                      ["fail", "読取に失敗したとき"],
                      ["NG", "NG になったとき"],
                      ["REVIEW", "要確認になったとき"],
                    ] as const
                  ).map(([k, label]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-600"
                        checked={s.notifyOn[k]}
                        onChange={(e) => set({ notifyOn: { ...s.notifyOn, [k]: e.target.checked } })}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Users className="size-5" />} title="担当者・自動実行" />
            <div className="space-y-4 p-5">
              <label className="block">
                <span className="text-[12.5px] font-semibold text-slate-700">確認者として記録する名前</span>
                <input
                  value={s.staffName}
                  onChange={(e) => set({ staffName: e.target.value })}
                  className="mt-1 block h-9 w-full rounded-md border border-slate-300 px-3 text-[13px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
                <span className="mt-1 block text-[11.5px] text-slate-500">実際は Google アカウントから自動で記録します。</span>
              </label>
              <label className="block">
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700">
                  <Timer className="size-3.5" />
                  Gmail を確認する間隔
                </span>
                <select value={s.interval} onChange={(e) => set({ interval: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[13px]">
                  {["5分ごと", "15分ごと", "30分ごと", "1時間ごと", "毎朝 9時"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<ScanText className="size-5" />} title="OCR の方式" right={<Link href="/ocr" className="text-xs font-semibold text-brand-700 hover:underline">比較を見る</Link>} />
            <div className="space-y-2 p-5">
              {(
                [
                  ["gemini", "生成AI（Gemini API）", "推奨"],
                  ["vision", "Cloud Vision API", ""],
                  ["drive", "Google ドライブの OCR", ""],
                ] as const
              ).map(([k, label, tag]) => (
                <label key={k} className={cx("flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 ring-1 ring-inset", s.ocrEngine === k ? "bg-brand-50 ring-brand-300" : "ring-slate-200 hover:bg-slate-50")}>
                  <input type="radio" name="ocr" className="accent-brand-600" checked={s.ocrEngine === k} onChange={() => set({ ocrEngine: k })} />
                  <span className="flex-1 text-[13px] font-medium text-ink">{label}</span>
                  {tag && <Pill tone="emerald">{tag}</Pill>}
                </label>
              ))}
              <p className="pt-1 text-[11.5px] leading-relaxed text-slate-500">設定シートで切り替えられるように作ります（デモでは表示のみ）。</p>
            </div>
          </Card>
        </div>
      </div>
      <div className="mt-4 text-xs text-slate-400">対応通貨：{CURRENCIES.map((c) => c.code).join("・")}（追加可能）</div>
    </>
  );
}
