"use client";

import type { ReactNode } from "react";
import { currencyJa } from "@/lib/currency";
import { DOCS, PARTNERS } from "@/lib/data";
import { fmt0, fmt2, fmtDateJa, fmtJst, fmtRate, fmtSigned0, fmtSigned2 } from "@/lib/format";
import type { EvalLine, Evaluation } from "@/lib/reconcile";
import type { Settings } from "@/lib/types";
import { STATUS_CELL, cx, statusLabel } from "@/components/ui";

export type SourceRef = { panel: "purchase" | "invoice" | "our"; lineIds?: string[]; code?: string | null };

export interface GridCell {
  key: string;
  v?: ReactNode;
  /** 数式バーに出す説明（どこから来た値か） */
  f?: string;
  cls?: string;
  span?: number;
  src?: SourceRef;
  rowLines?: string[];
  /** マウスを乗せたときに出す全文（列幅で切れる文字用） */
  tip?: string;
}

const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O"];
const WIDTHS = [56, 104, 92, 90, 62, 62, 96, 40, 8, 56, 104, 90, 64, 96, 40];

const LAB = "bg-slate-50 text-slate-500 text-[11.5px] font-medium";
const NUM = "text-right tnum";
const HEAD = "bg-[#e8eef7] text-[11px] font-semibold text-brand-900 text-center";

function Corner({ color = "#2563eb" }: { color?: string }) {
  return <span className="absolute right-0 top-0 size-0 border-l-[7px] border-t-[7px] border-l-transparent" style={{ borderTopColor: color }} />;
}

function lineLabel(doc: string, l: EvalLine) {
  return `${doc} の ${l.index} 行目`;
}

export function buildRows(ev: Evaluation, s: Settings): GridCell[][] {
  const p = PARTNERS[ev.tx.partner];
  const pDoc = DOCS[ev.tx.purchaseDocId];
  const iDoc = DOCS[ev.tx.invoiceDocId];
  const rows: GridCell[][] = [];

  /* 輸出側の行：香港側の明細 ＋ 弊社INVOICE にあって香港側にない通貨 */
  type ExRow = { line?: EvalLine; missingCode?: string };
  const exRows: ExRow[] = ev.exportLines.map((l) => ({ line: l }));
  for (const q of ev.qty) if (q.theirs === 0 && q.ours) exRows.push({ missingCode: q.key });
  const imRows = ev.importLines;
  const n = Math.max(exRows.length, imRows.length, 1);
  const firstLine = 7;
  const totalRow = firstLine + n;
  const statedRow = totalRow + 1;
  const ref = (col: string, r: number) => `${col}${r}`;

  const dispDiff = ev.diff == null ? "—" : `${fmtSigned2(ev.diff)} HKD`;
  const diffCls = ev.diff == null ? "text-slate-400" : ev.baseStatus === "OK" ? "text-emerald-700" : ev.baseStatus === "NG" ? "text-rose-700" : "text-amber-700";

  /* 1〜3 行目：見出し */
  rows.push([
    { key: "title", span: 8, v: <span className="text-[14px] font-bold tracking-tight text-ink">外貨照合　確認用シート</span> },
    { key: "g1", span: 1 },
    { key: "st-l", v: "判定", cls: LAB },
    {
      key: "st",
      span: 2,
      v: statusLabel(ev.display),
      cls: cx(STATUS_CELL[ev.display], "text-center text-[13px] font-bold"),
      f: `=判定（差額 ${dispDiff}、OK ±${fmt0(s.okMax)}／要確認 ±${fmt0(s.reviewMax)}、チェック項目）→ ${statusLabel(ev.display)}`,
    },
    { key: "df-l", v: "差額", cls: LAB },
    { key: "df", span: 2, v: dispDiff, cls: cx(NUM, "font-bold", diffCls), f: ev.diff == null ? "書類が揃っていないため未計算" : `=${ref("G", totalRow)}−${ref("N", totalRow)}　（輸出 HKD 合計 − 輸入 HKD 合計）` },
  ]);
  rows.push([
    { key: "pt-l", v: "取引先", cls: LAB },
    { key: "pt", span: 3, v: <span className="font-semibold">{p.name}</span>, f: `${p.name}（Gmail ラベル「${p.label}」）` },
    { key: "dt-l", v: "出荷日", cls: LAB },
    { key: "dt", span: 3, v: fmtDateJa(ev.tx.shipDate), cls: "tnum", f: `弊社INVOICE の日付。香港側の書類は ${p.dateFormat} の書式で読み取り、この日付で紐付けます。` },
    { key: "g2", span: 1 },
    { key: "jp-l", v: "円換算", cls: LAB },
    {
      key: "jp",
      span: 2,
      v: ev.diffJpy == null ? "—" : `${fmtSigned0(ev.diffJpy)} 円`,
      cls: cx(NUM, diffCls),
      f: ev.diffJpy == null ? "未計算" : `=${ref("N", 1)} × ${s.jpyPerHkd}　（設定シートの円換算レート 1 HKD ＝ ${s.jpyPerHkd} 円）`,
    },
    { key: "bs-l", v: "判定基準", cls: LAB },
    { key: "bs", span: 2, v: `OK ±${fmt0(s.okMax)}／NG ±${fmt0(s.reviewMax)}超`, cls: "text-[11.5px] text-slate-600", f: "設定シートで変更できます" },
  ]);
  rows.push([
    { key: "oi-l", v: "弊社", cls: LAB },
    { key: "oi", span: 3, v: `${ev.tx.ourInvoice.invoiceNo}（弊社INVOICE）`, cls: "tnum", src: { panel: "our" }, f: `輸出入スプシ「${p.exportFile}」のシート「${ev.tx.ourInvoice.sheetName}」（OCR は使わず直接読込）` },
    { key: "pd-l", v: "輸出", cls: LAB },
    {
      key: "pd",
      span: 3,
      v: ev.hasPurchase ? `買取明細 ${pDoc.docNo}` : ev.purchaseFailed ? "読取失敗（再送待ち）" : "未着",
      cls: cx("tnum", !ev.hasPurchase && "text-rose-600 font-semibold"),
      src: { panel: "purchase" },
      f: ev.hasPurchase ? `OCR：書類番号 ${pDoc.docNo}・日付 ${pDoc.dateText}・参照 ${pDoc.ref}` : "買取明細がまだ読み込まれていません",
    },
    { key: "g3", span: 1 },
    { key: "iv-l", v: "輸入", cls: LAB },
    {
      key: "iv",
      span: 2,
      v: ev.hasInvoice ? `インボイス ${iDoc.docNo}` : "未着",
      cls: cx("tnum", !ev.hasInvoice && "text-rose-600 font-semibold"),
      src: { panel: "invoice" },
      f: ev.hasInvoice ? `OCR：書類番号 ${iDoc.docNo}・日付 ${iDoc.dateText}・参照 ${iDoc.ref}` : "インボイスがまだ届いていません",
    },
    { key: "cf-l", v: "確認者", cls: LAB },
    {
      key: "cf",
      span: 2,
      v: ev.confirmed ? `${ev.confirmed.by}` : "—",
      cls: cx("text-[11.5px]", ev.confirmed ? "text-teal-700 font-semibold" : "text-slate-400"),
      f: ev.confirmed ? `${ev.confirmed.by}　${fmtJst(ev.confirmed.at)}${ev.confirmed.comment ? `　「${ev.confirmed.comment}」` : ""}` : "まだ人の確認は入っていません",
    },
  ]);
  rows.push([{ key: "sp4", span: 15 }]);

  /* 5〜6 行目：表の見出し */
  rows.push([
    { key: "ex-h", span: 8, v: "輸出　香港側の買取明細（OCR） × 弊社INVOICE の数量", cls: "bg-brand-700 text-white text-[12px] font-semibold" },
    { key: "g5", span: 1 },
    { key: "im-h", span: 6, v: "輸入　香港側のインボイス（OCR）", cls: "bg-brand-700 text-white text-[12px] font-semibold" },
  ]);
  rows.push(
    ["通貨", "原文表記", "弊社INVOICE", "買取明細", "数量差", "レート", "HKD額", "検算", "", "通貨", "原文表記", "外貨額", "レート", "HKD額", "検算"].map((h, i) =>
      i === 8 ? { key: `h${i}` } : { key: `h${i}`, v: h, cls: HEAD },
    ),
  );

  /* 明細行 */
  const seen = new Set<string>();
  for (let i = 0; i < n; i++) {
    const r = firstLine + i;
    const cells: GridCell[] = [];
    const ex = exRows[i];
    if (ex?.line) {
      const l = ex.line;
      const key = l.code ?? `?${l.raw}`;
      const q = ev.qty.find((x) => x.key === key);
      const first = !seen.has(key) && !l.excluded;
      if (!l.excluded) seen.add(key);
      const src: SourceRef = { panel: "purchase", lineIds: [l.id] };
      const hand = !!l.hand;
      const unresolved = hand && !l.choice;
      const handCls = l.excluded ? "text-slate-400 line-through" : unresolved ? "bg-orange-50" : hand ? "bg-orange-50/50" : "";
      const docName = `買取明細 ${pDoc.docNo}`;
      cells.push(
        {
          key: `a${r}`,
          v: (
            <>
              {l.code ?? "？"}
              {l.normalized && <Corner />}
            </>
          ),
          cls: cx("relative font-semibold", l.code === null && "bg-rose-100 text-rose-700", handCls),
          src,
          rowLines: [l.id],
          f: l.code === null ? `「${l.raw}」は表記ゆれ辞書にありません（設定シートで追加できます）` : l.normalized ? `=辞書(${ref("B", r)})　表記ゆれ辞書で「${l.raw}」→「${l.code}」（${currencyJa(l.code)}）に補正` : `${l.code}（${currencyJa(l.code)}）`,
        },
        {
          key: `b${r}`,
          v: (
            <>
              {l.raw}
              {l.note && <span className="ml-1 text-[10.5px] text-slate-400">{l.note}</span>}
              {hand && <span className="ml-1 text-orange-600">✎</span>}
            </>
          ),
          cls: cx("text-[11.5px] text-slate-600", handCls),
          tip: `${l.raw}${l.note ? ` ${l.note}` : ""}`,
          src,
          rowLines: [l.id],
          f: `OCR：${lineLabel(docName, l)}「${l.raw}${l.note ? ` ${l.note}` : ""}」　信頼度 ${Math.round(l.conf * 100)}%${l.hand?.kind === "addition" ? "　※手書きで追加された行" : ""}`,
        },
        first && q
          ? {
              key: `c${r}`,
              v: q.ours == null ? "記載なし" : fmt0(q.ours),
              cls: cx(NUM, q.ours == null && "text-rose-600"),
              src: { panel: "our", code: l.code },
              rowLines: q.lineIds,
              f: q.ours == null ? `弊社INVOICE に ${q.label} はありません` : `=輸出入スプシ!${ev.tx.ourInvoice.sheetName}「${l.code}」の数量（金種 × 枚数の合計）＝ ${fmt0(q.ours)}`,
            }
          : { key: `c${r}`, v: l.excluded ? "" : "（合算）", cls: "text-right text-[11px] text-slate-400", src: { panel: "our", code: l.code }, rowLines: [l.id], f: "同じ通貨の行は合算して、1 行目で弊社INVOICE と比べます" },
        {
          key: `d${r}`,
          v: fmt0(l.amount),
          cls: cx(NUM, handCls, !l.excluded && l.lowConf && "underline decoration-amber-500 decoration-dotted underline-offset-2"),
          src,
          rowLines: [l.id],
          f:
            l.hand?.kind === "correction"
              ? `OCR：手書きの訂正 ${fmt0(l.hand.printedAmount ?? 0)} → ${fmt0(l.amount)}（印字に取消線）　採用：${l.choice === "printed" ? "印字" : l.choice === "hand" ? "手書き" : "未確定（手書きで仮計算）"}`
              : `OCR：${lineLabel(docName, l)}の外貨額 ${fmt0(l.amount)}　信頼度 ${Math.round(l.conf * 100)}%`,
        },
        first && q
          ? {
              key: `e${r}`,
              v: q.diff === 0 ? "0" : fmtSigned0(q.diff),
              cls: cx(NUM, "font-semibold", q.diff === 0 ? "text-emerald-700" : "bg-rose-100 text-rose-700"),
              src: { panel: "our", code: l.code, lineIds: q.lineIds },
              rowLines: q.lineIds,
              f: `=${q.lineIds.length > 1 ? `SUM(買取明細の ${q.label} ${q.lineIds.length}行)` : ref("D", r)} − ${ref("C", r)}　${q.diff === 0 ? "一致" : `数量が ${fmt0(Math.abs(q.diff))} ${q.label} 違います`}`,
            }
          : { key: `e${r}`, v: "", rowLines: [l.id] },
        {
          key: `f${r}`,
          v: (
            <>
              {fmtRate(l.rate)}
              {l.unit !== 1 && <span className="text-[10px] text-slate-400">/K</span>}
            </>
          ),
          cls: cx(NUM, handCls),
          src,
          rowLines: [l.id],
          f: `OCR：レート ${fmtRate(l.rate)} HKD${l.unit !== 1 ? `（${fmt0(l.unit)} ${l.code ?? l.raw} あたり）` : ""}`,
        },
        {
          key: `g${r}`,
          v: fmt2(l.hkd),
          cls: cx(NUM, handCls),
          src,
          rowLines: [l.id],
          f:
            l.hand?.kind === "correction"
              ? `OCR：手書きの訂正 ${fmt2(l.hand.printedHkd ?? 0)} → ${fmt2(l.hkd)}`
              : `OCR：${lineLabel(docName, l)}の HKD額 ${fmt2(l.hkd)}`,
        },
        {
          key: `h${r}`,
          v: l.excluded ? "—" : l.rowOk ? "✓" : "✕",
          cls: cx("text-center font-bold", l.excluded ? "text-slate-300" : l.rowOk ? "text-emerald-600" : "bg-rose-100 text-rose-700"),
          src,
          rowLines: [l.id],
          f: `=ROUND(${ref("D", r)} × ${ref("F", r)}${l.unit !== 1 ? ` ÷ ${l.unit}` : ""}, 2) ＝ ${fmt2(l.calc)}　→ 書類の HKD額 ${fmt2(l.hkd)} と${l.rowOk ? "一致" : "不一致"}（許容差 ±${fmt2(s.rowTolerance)}）`,
        },
      );
    } else if (ex?.missingCode) {
      const q = ev.qty.find((x) => x.key === ex.missingCode);
      cells.push(
        { key: `a${r}`, v: ex.missingCode, cls: "font-semibold bg-rose-50", src: { panel: "our", code: ex.missingCode } },
        { key: `b${r}`, v: "（記載なし）", cls: "text-rose-600 bg-rose-50", f: "弊社INVOICE にある通貨が、買取明細に見つかりません" },
        { key: `c${r}`, v: fmt0(q?.ours ?? 0), cls: NUM, src: { panel: "our", code: ex.missingCode }, f: `=輸出入スプシ!${ev.tx.ourInvoice.sheetName}「${ex.missingCode}」の数量` },
        { key: `d${r}`, v: "0", cls: cx(NUM, "text-slate-400") },
        { key: `e${r}`, v: fmtSigned0(q?.diff ?? 0), cls: cx(NUM, "font-semibold bg-rose-100 text-rose-700"), src: { panel: "our", code: ex.missingCode }, f: `買取明細に ${ex.missingCode} の記載がありません` },
        { key: `f${r}` },
        { key: `g${r}` },
        { key: `h${r}` },
      );
    } else {
      cells.push(...["a", "b", "c", "d", "e", "f", "g", "h"].map((c) => ({ key: `${c}${r}` })));
    }
    cells.push({ key: `i${r}` });

    const im = imRows[i];
    if (im) {
      const src: SourceRef = { panel: "invoice", lineIds: [im.id] };
      const docName = `インボイス ${iDoc.docNo}`;
      cells.push(
        {
          key: `j${r}`,
          v: (
            <>
              {im.code ?? "？"}
              {im.normalized && <Corner />}
            </>
          ),
          cls: cx("relative font-semibold", im.code === null && "bg-rose-100 text-rose-700"),
          src,
          rowLines: [im.id],
          f: im.code === null ? `「${im.raw}」は表記ゆれ辞書にありません` : im.normalized ? `=辞書(${ref("K", r)})　「${im.raw}」→「${im.code}」に補正` : `${im.code}（${currencyJa(im.code)}）`,
        },
        { key: `k${r}`, v: im.raw, tip: im.raw, cls: "text-[11.5px] text-slate-600", src, rowLines: [im.id], f: `OCR：${lineLabel(docName, im)}「${im.raw}」　信頼度 ${Math.round(im.conf * 100)}%` },
        { key: `l${r}`, v: fmt0(im.amount), cls: NUM, src, rowLines: [im.id], f: `OCR：外貨額 ${fmt0(im.amount)}` },
        { key: `m${r}`, v: fmtRate(im.rate), cls: NUM, src, rowLines: [im.id], f: `OCR：レート ${fmtRate(im.rate)} HKD` },
        { key: `n${r}`, v: fmt2(im.hkd), cls: NUM, src, rowLines: [im.id], f: `OCR：${lineLabel(docName, im)}の HKD額 ${fmt2(im.hkd)}` },
        {
          key: `o${r}`,
          v: im.rowOk ? "✓" : "✕",
          cls: cx("text-center font-bold", im.rowOk ? "text-emerald-600" : "bg-rose-100 text-rose-700"),
          src,
          rowLines: [im.id],
          f: `=ROUND(${ref("L", r)} × ${ref("M", r)}, 2) ＝ ${fmt2(im.calc)}　→ ${im.rowOk ? "一致" : "不一致"}`,
        },
      );
    } else {
      cells.push(...["j", "k", "l", "m", "n", "o"].map((c) => ({ key: `${c}${r}` })));
    }
    rows.push(cells);
  }

  /* 合計 */
  const exFirst = firstLine;
  const exLast = firstLine + n - 1;
  rows.push([
    { key: "ext-l", span: 6, v: "輸出 HKD 合計", cls: "text-right font-semibold bg-[#fff6cc]" },
    {
      key: "ext",
      v: ev.hasPurchase ? fmt2(ev.exportTotal) : "—",
      cls: cx(NUM, "font-bold bg-[#ffe98a]"),
      src: { panel: "purchase" },
      f: ev.hasPurchase ? `=SUM(${ref("G", exFirst)}:${ref("G", exLast)})${ev.exportLines.some((l) => l.excluded) ? "　（除外した行は含めない）" : ""}` : "未計算",
    },
    { key: "ext-c", v: "", cls: "bg-[#fff6cc]" },
    { key: "gt", span: 1 },
    { key: "imt-l", span: 4, v: "輸入 HKD 合計", cls: "text-right font-semibold bg-[#fff6cc]" },
    { key: "imt", v: ev.hasInvoice ? fmt2(ev.importTotal) : "—", cls: cx(NUM, "font-bold bg-[#ffe98a]"), src: { panel: "invoice" }, f: ev.hasInvoice ? `=SUM(${ref("N", exFirst)}:${ref("N", exLast)})` : "未計算" },
    { key: "imt-c", v: "", cls: "bg-[#fff6cc]" },
  ]);
  rows.push([
    { key: "exs-l", span: 6, v: ev.exportStatedHand ? "書類に書かれた合計（手書き）" : "書類に書かれた合計", cls: "text-right text-[11.5px] text-slate-500" },
    {
      key: "exs",
      v: ev.exportStated == null ? "—" : fmt2(ev.exportStated),
      cls: cx(NUM, !ev.exportStatedOk && "bg-rose-100 text-rose-700 font-semibold"),
      src: { panel: "purchase" },
      f: ev.exportStated == null ? "未読込" : `OCR：買取明細の TOTAL ${fmt2(ev.exportStated)}${ev.exportStatedHand ? `（印字 ${fmt2(pDoc.statedTotal)} に取消線、手書きで訂正）` : ""}`,
    },
    { key: "exs-c", v: ev.exportStated == null ? "" : ev.exportStatedOk ? "✓" : "✕", cls: cx("text-center font-bold", ev.exportStatedOk ? "text-emerald-600" : "bg-rose-100 text-rose-700"), f: `=${ref("G", statedRow)} と ${ref("G", totalRow)} を比較` },
    { key: "gs", span: 1 },
    { key: "ims-l", span: 4, v: "書類に書かれた合計", cls: "text-right text-[11.5px] text-slate-500" },
    {
      key: "ims",
      v: ev.importStated == null ? "—" : fmt2(ev.importStated),
      cls: cx(NUM, !ev.importStatedOk && "bg-rose-100 text-rose-700 font-semibold"),
      src: { panel: "invoice" },
      f: ev.importStated == null ? "未読込" : `OCR：インボイスの TOTAL ${fmt2(ev.importStated)}${ev.importStatedOk ? "" : `　明細の合計 ${fmt2(ev.importTotal)} と ${fmt2(Math.abs(ev.importStated - ev.importTotal))} 違う → 照合には明細の合計を使用`}`,
    },
    { key: "ims-c", v: ev.importStated == null ? "" : ev.importStatedOk ? "✓" : "✕", cls: cx("text-center font-bold", ev.importStatedOk ? "text-emerald-600" : "bg-rose-100 text-rose-700"), f: `=${ref("N", statedRow)} と ${ref("N", totalRow)} を比較` },
  ]);
  return rows;
}

export function ConfirmGrid({
  rows,
  selectedKey,
  highlightLines,
  onSelect,
}: {
  rows: GridCell[][];
  selectedKey: string | null;
  highlightLines: string[];
  onSelect: (cell: GridCell, address: string) => void;
}) {
  return (
    <div className="max-h-[560px] overflow-auto">
      <table className="sheet w-max min-w-full table-fixed">
        <colgroup>
          <col style={{ width: 38 }} />
          {WIDTHS.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className="colhead" />
            {COLS.map((c) => (
              <th key={c} className="colhead">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, ri) => {
            let col = 0;
            const lineHit = cells.some((c) => c.rowLines?.some((id) => highlightLines.includes(id)));
            return (
              <tr key={ri}>
                <td className="rowhead">{ri + 1}</td>
                {cells.map((c) => {
                  const span = c.span ?? 1;
                  const address = `${COLS[col]}${ri + 1}`;
                  col += span;
                  const selectable = c.v !== undefined && c.v !== "";
                  const hit = lineHit && c.rowLines?.some((id) => highlightLines.includes(id));
                  return (
                    <td
                      key={c.key}
                      colSpan={span}
                      title={c.tip ?? (typeof c.v === "string" ? c.v : undefined)}
                      onClick={selectable ? () => onSelect(c, address) : undefined}
                      className={cx("cell", c.cls, selectable && "cursor-cell", selectedKey === c.key && "selected", hit && selectedKey !== c.key && "shadow-[inset_0_0_0_999px_rgba(250,204,21,0.22)]")}
                    >
                      {c.v}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
