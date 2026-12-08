import { CURRENCIES, DENOM_COLUMNS } from "@/lib/currency";
import { PARTNERS } from "@/lib/data";
import { fmt0, fmtDateJa } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { cx } from "@/components/ui";

/**
 * 輸出入スプシ（弊社INVOICE）。概略図の「輸出入 Googleスプシ」と同じ考え方で、
 * 金種ごとの枚数から数量を計算します。照合ではこのシートの数量を直接読むため OCR は使いません。
 */
export function OurInvoiceSheet({ tx, highlightCode, compact }: { tx: Transaction; highlightCode?: string | null; compact?: boolean }) {
  const p = PARTNERS[tx.partner];
  const byCode = new Map(tx.ourInvoice.rows.map((r) => [r.code, r]));
  const rows = CURRENCIES.map((c) => {
    const r = byCode.get(c.code);
    const qty = r ? Object.entries(r.counts).reduce((s, [d, n]) => s + Number(d) * n, 0) : 0;
    const pcs = r ? Object.values(r.counts).reduce((s, n) => s + n, 0) : 0;
    return { c, r, qty, pcs };
  });
  const totalPcs = rows.reduce((s, r) => s + r.pcs, 0);

  const cell = "border border-slate-300 px-1.5 text-right tnum";
  return (
    <div className={cx("overflow-x-auto rounded-md border border-slate-300 bg-white", compact ? "text-[10.5px]" : "text-[11.5px]")}>
      <table className="w-full min-w-[860px] border-collapse">
        <tbody>
          <tr>
            <td colSpan={17} className="border border-slate-300 bg-white py-1.5 text-center text-[14px] font-bold tracking-[0.25em]">
              INVOICE
            </td>
          </tr>
          <tr className="text-[11px]">
            <td colSpan={2} className="border border-slate-300 bg-slate-50 px-1.5 py-1 font-semibold">Shipped to</td>
            <td colSpan={5} className="border border-slate-300 px-1.5">{p.name}</td>
            <td colSpan={2} className="border border-slate-300 bg-slate-50 px-1.5 font-semibold">Shipped From</td>
            <td colSpan={3} className="border border-slate-300 px-1.5">INTERBANK, INC.</td>
            <td colSpan={2} className="border border-slate-300 bg-slate-50 px-1.5 font-semibold">Invoice No / Date</td>
            <td colSpan={3} className="border border-slate-300 px-1.5">
              {tx.ourInvoice.invoiceNo}　{fmtDateJa(tx.shipDate)}
            </td>
          </tr>
          <tr className="bg-[#dfe7f3] text-[10.5px] font-semibold">
            <td className="border border-slate-300 px-1.5 py-1">Banknote</td>
            <td className="border border-slate-300 px-1.5 text-right">Quantity</td>
            {DENOM_COLUMNS.map((d) => (
              <td key={d} className="border border-slate-300 px-1 text-right">
                {fmt0(d)}
              </td>
            ))}
            <td className="border border-slate-300 px-1.5 text-right">枚数</td>
          </tr>
          {rows.map(({ c, r, qty, pcs }) => {
            const hl = highlightCode === c.code;
            return (
              <tr key={c.code} className={cx("h-[22px]", hl && "outline-2 -outline-offset-2 outline-amber-500")} style={hl ? { background: "rgba(250,204,21,0.25)" } : undefined}>
                <td className="border border-slate-300 bg-[#eef6ea] px-1.5 font-semibold text-emerald-900">{c.code}</td>
                <td className={cx(cell, "font-semibold", qty ? "text-ink" : "text-slate-400")}>{fmt0(qty)}</td>
                {DENOM_COLUMNS.map((d) => {
                  const valid = c.denoms.includes(d);
                  const n = r?.counts[d];
                  return (
                    <td key={d} className={cx(cell, !valid && "bg-[#9ca3af]/55", valid && !!n && "bg-[#fff3c4] font-medium", valid && !n && "bg-[#fffbea]")}>
                      {valid && n ? fmt0(n) : ""}
                    </td>
                  );
                })}
                <td className={cx(cell, pcs ? "" : "text-slate-400")}>{fmt0(pcs)}</td>
              </tr>
            );
          })}
          <tr className="h-[24px] bg-slate-50 font-semibold">
            <td className="border border-slate-300 px-1.5">TOTAL</td>
            <td className="border border-slate-300" />
            <td colSpan={14} className="border border-slate-300 px-1.5 text-right text-[10.5px] font-normal text-slate-500">
              灰色＝存在しない金種　黄色＝枚数を入力したセル
            </td>
            <td className={cell}>{fmt0(totalPcs)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
