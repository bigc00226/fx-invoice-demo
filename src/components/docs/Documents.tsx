import type { CSSProperties, ReactNode } from "react";
import { DOCS, PARTNERS } from "@/lib/data";
import { fmt0, fmt2, fmtRate } from "@/lib/format";
import type { AttachmentQuality, DocLine, HKDoc } from "@/lib/types";
import { Hand, RoundStamp, Signature, SquareChop, Struck } from "./Ink";

/*
 * 香港側の書類を「紙」として描画します。
 * 実際の運用では、ここにあたるのは Gmail の添付ファイル（PDF・写真）です。
 */

export interface DocRenderProps {
  doc: HKDoc;
  highlight?: string[];
  overlay?: boolean;
}

const DOC_WIDTH = 640;

function confColor(c: number) {
  if (c >= 0.9) return "22,163,74";
  if (c >= 0.75) return "217,119,6";
  return "220,38,38";
}

function rowStyle(line: DocLine | null, highlight: string[] | undefined, overlay: boolean | undefined): CSSProperties | undefined {
  const hl = line && highlight?.includes(line.id);
  if (hl) return { background: "rgba(250,204,21,0.38)", boxShadow: "inset 0 0 0 2px rgba(217,119,6,0.9)" };
  if (overlay && line) {
    const c = confColor(line.conf);
    return { background: `rgba(${c},0.07)`, boxShadow: `inset 0 0 0 1.5px rgba(${c},0.75)` };
  }
  return undefined;
}

function ConfTag({ line, overlay }: { line: DocLine; overlay?: boolean }) {
  if (!overlay) return null;
  return (
    <span
      className="absolute -right-1 top-1/2 translate-x-full -translate-y-1/2 rounded px-1 font-sans text-[9px] font-bold text-white"
      style={{ background: `rgb(${confColor(line.conf)})` }}
    >
      {Math.round(line.conf * 100)}%
    </span>
  );
}

/* ---------------- Harbour Exchange：買取明細（書式A） ---------------- */

function HarbourStatement({ doc, highlight, overlay }: DocRenderProps) {
  const rows = [...doc.lines, null, null];
  return (
    <div className="px-9 py-8 font-type text-[11.5px] leading-snug text-[#1c1c1c]">
      <div className="text-center">
        <div className="text-[20px] font-bold tracking-[0.16em]">HARBOUR EXCHANGE LIMITED</div>
        <div className="mt-0.5 text-[10px] tracking-wide">LICENSED MONEY SERVICE OPERATOR</div>
        <div className="text-[10px]">G/F, Shop 15, Tsim Sha Tsui, Kowloon, Hong Kong</div>
      </div>
      <div className="my-3 border-y-2 border-black py-1 text-center text-[15px] font-bold tracking-[0.32em]">PURCHASE STATEMENT</div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-0.5">
        <div>CUSTOMER : INTERBANK, INC. (TOKYO)</div>
        <div className="text-right">STATEMENT NO. : {doc.docNo}</div>
        <div>YOUR REF : {doc.ref}</div>
        <div className="text-right">DATE : {doc.dateText}</div>
      </div>
      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="border-y border-black text-[11px]">
            <th className="py-1 text-left font-bold">S.NO</th>
            <th className="py-1 text-left font-bold">CURRENCY</th>
            <th className="py-1 text-left font-bold">T.TYPE</th>
            <th className="py-1 text-right font-bold">F.C AMOUNT</th>
            <th className="py-1 text-right font-bold">RATE</th>
            <th className="py-1 pr-1 text-right font-bold">HKD AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l, i) => (
            <tr key={l?.id ?? `blank-${i}`} style={rowStyle(l, highlight, overlay)} className="h-[25px]">
              <td className="py-0.5">{l ? String(i + 1).padStart(2, "0") : ""}</td>
              <td className="py-0.5">
                {l?.raw}
                {l?.note && <span className="ml-1.5 text-[9.5px]">({l.note})</span>}
              </td>
              <td className="py-0.5">{l ? "Buy" : ""}</td>
              <td className="py-0.5 text-right">{l ? fmt2(l.amount) : ""}</td>
              <td className="py-0.5 text-right">
                {l ? fmtRate(l.rate) : ""}
                {l && l.unit !== 1 ? <span className="text-[9px]">/K</span> : ""}
              </td>
              <td className="relative py-0.5 pr-1 text-right">
                {l ? fmt2(l.hkd) : ""}
                {l && <ConfTag line={l} overlay={overlay} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-1 flex justify-end gap-10 border-t-2 border-black pt-1.5 text-[12.5px] font-bold">
        <span>TOTAL HKD</span>
        <span className="pr-1">{fmt2(doc.statedTotal)}</span>
      </div>
      <div className="mt-2 text-[10px]">REMARKS : WON RATE QUOTED PER 1,000. ALL NOTES COUNTED IN CUSTOMER&apos;S ABSENCE BY CCTV.</div>
      <div className="mt-6 flex items-end justify-between">
        <div>
          <div className="h-10">
            <Signature variant={1} width={110} />
          </div>
          <div className="w-44 border-t border-black pt-0.5 text-[10px]">RECEIVED BY</div>
        </div>
        <div className="relative text-right">
          <div className="absolute -top-11 right-10">
            <RoundStamp top="HARBOUR EXCHANGE LTD" center={["HONG KONG", "PAID"]} bottom="★ ACCOUNTS ★" />
          </div>
          <div className="h-10" />
          <div className="w-56 border-t border-black pt-0.5 text-[10px]">FOR AND ON BEHALF OF HARBOUR EXCHANGE LTD.</div>
        </div>
      </div>
      <div className="mt-5 text-[7.5px] leading-[1.35] text-neutral-500">
        TERMS &amp; CONDITIONS: The rates stated above are applicable to this transaction only. Any discrepancy must be reported within 3 working
        days from the date of this statement. This statement is computer generated.
      </div>
    </div>
  );
}

/* ---------------- Harbour Exchange：インボイス（書式A） ---------------- */

function HarbourInvoice({ doc, highlight, overlay }: DocRenderProps) {
  return (
    <div className="px-9 py-8 font-sans text-[11.5px] leading-snug text-[#1f2633]">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 40 40" className="size-10" aria-hidden>
            <circle cx="20" cy="20" r="19" fill="#17325c" />
            <path d="M10 25c4-3 7-3 10 0s6 3 10 0" stroke="#fff" strokeWidth="2" fill="none" />
            <path d="M13 12v9M27 12v9M13 16.5h14" stroke="#fff" strokeWidth="2.2" />
          </svg>
          <div>
            <div className="text-[14px] font-bold tracking-wide text-[#17325c]">HARBOUR EXCHANGE LIMITED</div>
            <div className="text-[9.5px] text-slate-500">G/F, Shop 15, Tsim Sha Tsui, Kowloon, Hong Kong</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[26px] font-black tracking-[0.12em] text-[#17325c]">INVOICE</div>
        </div>
      </div>
      <div className="mt-5 flex justify-between gap-6">
        <div>
          <div className="text-[9.5px] font-bold tracking-wider text-slate-500">BILL TO</div>
          <div className="mt-0.5 font-semibold">INTERBANK, INC.</div>
          <div>Tokyo, Japan</div>
        </div>
        <table className="text-[11px]">
          <tbody>
            <tr>
              <td className="pr-3 text-slate-500">Invoice No.</td>
              <td className="font-semibold">{doc.docNo}</td>
            </tr>
            <tr>
              <td className="pr-3 text-slate-500">Date</td>
              <td className="font-semibold">{doc.dateText}</td>
            </tr>
            <tr>
              <td className="pr-3 text-slate-500">Your Ref.</td>
              <td className="font-semibold">{doc.ref}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="bg-[#17325c] text-[10.5px] text-white">
            <th className="px-2 py-1.5 text-left font-semibold">NO.</th>
            <th className="px-2 py-1.5 text-left font-semibold">CURRENCY</th>
            <th className="px-2 py-1.5 text-right font-semibold">QUANTITY</th>
            <th className="px-2 py-1.5 text-right font-semibold">RATE (HKD)</th>
            <th className="px-2 py-1.5 text-right font-semibold">AMOUNT (HKD)</th>
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l, i) => (
            <tr key={l.id} className="h-[27px] border-b border-slate-200" style={rowStyle(l, highlight, overlay)}>
              <td className="px-2">{i + 1}</td>
              <td className="px-2 font-semibold">{l.raw}</td>
              <td className="px-2 text-right">{fmt2(l.amount)}</td>
              <td className="px-2 text-right">{fmtRate(l.rate)}</td>
              <td className="relative px-2 text-right">
                {fmt2(l.hkd)}
                <ConfTag line={l} overlay={overlay} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex justify-end">
        <div className="flex min-w-[300px] items-center justify-between bg-[#e9eef6] px-3 py-2 text-[12.5px] font-bold text-[#17325c]">
          <span>TOTAL AMOUNT IN HKD</span>
          <span>{fmt2(doc.statedTotal)}</span>
        </div>
      </div>
      <div className="mt-3 text-[10px] text-slate-500">Settled against the purchase statement of the same shipment (Ref. {doc.ref}).</div>
      <div className="mt-8 flex items-end justify-between">
        <div className="text-[9.5px] text-slate-500">
          Thank you for your business.
          <br />
          Please quote the invoice number on all correspondence.
        </div>
        <div className="relative text-center">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2">
            <RoundStamp top="HARBOUR EXCHANGE LTD" center={["H.K."]} bottom="AUTHORISED" color="#1d3f8f" rotate={9} size={104} />
          </div>
          <div className="h-8">
            <Signature width={104} />
          </div>
          <div className="w-48 border-t border-slate-400 pt-0.5 text-[10px] text-slate-600">Authorised Signature</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Lion Rock：買入單 PURCHASE NOTE（書式B） ---------------- */

function LionRockHeader({ title, titleZh, doc }: { title: string; titleZh: string; doc: HKDoc }) {
  return (
    <>
      <div className="flex items-start justify-between">
        <div>
          <div className="font-cjk text-[23px] font-bold tracking-[0.2em] text-[#a3161d]">獅山找換有限公司</div>
          <div className="text-[12px] font-bold tracking-[0.12em] text-[#a3161d]">LION ROCK MONEY CHANGER LTD.</div>
          <div className="mt-0.5 font-cjk text-[10px] text-[#7a2a2a]">九龍旺角　Mong Kok, Kowloon, Hong Kong</div>
        </div>
        <div className="text-right">
          <div className="font-cjk text-[17px] font-bold tracking-[0.3em] text-[#a3161d]">{titleZh}</div>
          <div className="text-[12px] font-bold tracking-[0.2em] text-[#a3161d]">{title}</div>
          <div className="mt-1 font-mono text-[12px] font-bold text-[#c62828]">No. {doc.docNo}</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-6 border-y border-[#a3161d]/60 py-1.5 text-[11px]">
        <div>
          <span className="font-cjk text-[#a3161d]">客戶 Customer：</span>
          <span className="font-type font-bold">INTERBANK INC.</span>
        </div>
        <div className="text-right">
          <span className="font-cjk text-[#a3161d]">日期 Date：</span>
          <span className="font-type font-bold">{doc.dateText}</span>
        </div>
      </div>
    </>
  );
}

function LionRockNote({ doc, highlight, overlay }: DocRenderProps) {
  const ruled = 8;
  const typed = doc.lines.filter((l) => l.hand?.kind !== "addition");
  const added = doc.lines.filter((l) => l.hand?.kind === "addition");
  const rows: (DocLine | null)[] = [...typed, ...added];
  while (rows.length < ruled) rows.push(null);
  const hasHand = doc.lines.some((l) => l.hand);

  const cell = "border-r border-[#a3161d]/40 px-2";
  return (
    <div className="relative px-9 py-8 text-[11.5px] text-[#222]">
      <LionRockHeader title="PURCHASE NOTE" titleZh="買入單" doc={doc} />
      <table className="mt-3 w-full border-collapse border border-[#a3161d]/60">
        <thead>
          <tr className="bg-[#a3161d]/[0.06] text-[10.5px] text-[#a3161d]">
            <th className={`${cell} py-1 text-left font-semibold`}>
              <span className="font-cjk">貨幣</span> DESCRIPTION
            </th>
            <th className={`${cell} py-1 text-right font-semibold`}>
              <span className="font-cjk">數量</span> AMOUNT
            </th>
            <th className={`${cell} py-1 text-right font-semibold`}>
              <span className="font-cjk">匯率</span> RATE
            </th>
            <th className="px-2 py-1 text-right font-semibold">
              <span className="font-cjk">港幣</span> HK$
            </th>
          </tr>
        </thead>
        <tbody className="font-type">
          {rows.map((l, i) => {
            const isAdd = l?.hand?.kind === "addition";
            const isCorr = l?.hand?.kind === "correction";
            return (
              <tr key={l?.id ?? `r-${i}`} className="h-[29px] border-b border-[#a3161d]/30" style={rowStyle(l, highlight, overlay)}>
                <td className={cell}>{l && (isAdd ? <Hand rotate={-2}>{l.raw}</Hand> : l.raw)}</td>
                <td className={`${cell} text-right`}>
                  {l &&
                    (isAdd ? (
                      <Hand rotate={-3}>{fmt0(l.amount)}</Hand>
                    ) : isCorr ? (
                      <span className="relative inline-block">
                        <Struck>{fmt0(l.hand?.printedAmount ?? 0)}</Struck>
                        <span className="absolute -top-[17px] right-[-10px] whitespace-nowrap">
                          <Hand rotate={-6} size={19}>
                            {fmt0(l.amount)}
                          </Hand>
                        </span>
                      </span>
                    ) : (
                      fmt0(l.amount)
                    ))}
                </td>
                <td className={`${cell} text-right`}>
                  {l && (isAdd ? <Hand rotate={-2}>{fmtRate(l.rate)}</Hand> : <>{fmtRate(l.rate)}{l.unit !== 1 && <span className="text-[9px]">/K</span>}</>)}
                </td>
                <td className="relative px-2 text-right">
                  {l &&
                    (isAdd ? (
                      <Hand rotate={-3}>{fmt2(l.hkd)}</Hand>
                    ) : isCorr ? (
                      <span className="relative inline-block">
                        <Struck>{fmt2(l.hand?.printedHkd ?? 0)}</Struck>
                        <span className="absolute -top-[17px] right-[-8px] whitespace-nowrap">
                          <Hand rotate={-5} size={19}>
                            {fmt2(l.hkd)}
                          </Hand>
                        </span>
                      </span>
                    ) : (
                      fmt2(l.hkd)
                    ))}
                  {l && <ConfTag line={l} overlay={overlay} />}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="h-[32px] border-t-2 border-[#a3161d]/70">
            <td colSpan={3} className="px-2 text-right text-[11px] font-semibold text-[#a3161d]">
              <span className="font-cjk">總數</span> TOTAL HK$
            </td>
            <td className="px-2 text-right font-type text-[12.5px] font-bold">
              {doc.handTotal ? (
                <span className="inline-flex flex-col items-end">
                  <Hand rotate={-4} size={21}>
                    {fmt2(doc.handTotal)}
                  </Hand>
                  <Struck>{fmt2(doc.statedTotal)}</Struck>
                </span>
              ) : (
                fmt2(doc.statedTotal)
              )}
            </td>
          </tr>
        </tfoot>
      </table>
      <div className="mt-2 flex items-start justify-between gap-4">
        <div className="font-cjk text-[9.5px] text-[#7a2a2a]">韓圜匯率以每千計　KRW rate per 1,000</div>
        {hasHand && (
          <Hand rotate={-3} size={18} className="mr-6 mt-1">
            KRW recounted, PHP added — K.L.
          </Hand>
        )}
      </div>
      <div className="mt-6 flex items-end justify-between">
        <div>
          <div className="h-9">
            <Signature variant={0} width={100} />
          </div>
          <div className="w-40 border-t border-[#a3161d]/60 pt-0.5 text-[10px] text-[#a3161d]">
            <span className="font-cjk">經手人</span> Handled by
          </div>
        </div>
        <div className="mr-6">
          <SquareChop chars={["獅山", "找換"].flatMap((s) => s.split(""))} />
        </div>
      </div>
    </div>
  );
}

function LionRockInvoice({ doc, highlight, overlay }: DocRenderProps) {
  const cell = "border-r border-[#a3161d]/40 px-2";
  const rows: (DocLine | null)[] = [...doc.lines];
  while (rows.length < 6) rows.push(null);
  return (
    <div className="px-9 py-8 text-[11.5px] text-[#222]">
      <LionRockHeader title="INVOICE" titleZh="發票" doc={doc} />
      <table className="mt-3 w-full border-collapse border border-[#a3161d]/60">
        <thead>
          <tr className="bg-[#a3161d]/[0.06] text-[10.5px] text-[#a3161d]">
            <th className={`${cell} w-10 py-1 text-left font-semibold`}>
              <span className="font-cjk">項目</span>
            </th>
            <th className={`${cell} py-1 text-left font-semibold`}>
              <span className="font-cjk">貨幣</span> CURRENCY
            </th>
            <th className={`${cell} py-1 text-right font-semibold`}>
              <span className="font-cjk">數量</span> QTY
            </th>
            <th className={`${cell} py-1 text-right font-semibold`}>
              <span className="font-cjk">匯率</span> RATE
            </th>
            <th className="px-2 py-1 text-right font-semibold">
              <span className="font-cjk">金額</span> AMOUNT HK$
            </th>
          </tr>
        </thead>
        <tbody className="font-type">
          {rows.map((l, i) => (
            <tr key={l?.id ?? `r-${i}`} className="h-[29px] border-b border-[#a3161d]/30" style={rowStyle(l, highlight, overlay)}>
              <td className={cell}>{l ? i + 1 : ""}</td>
              <td className={cell}>{l?.raw}</td>
              <td className={`${cell} text-right`}>{l ? fmt0(l.amount) : ""}</td>
              <td className={`${cell} text-right`}>{l ? fmtRate(l.rate) : ""}</td>
              <td className="relative px-2 text-right">
                {l ? fmt2(l.hkd) : ""}
                {l && <ConfTag line={l} overlay={overlay} />}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="h-[32px] border-t-2 border-[#a3161d]/70">
            <td colSpan={4} className="px-2 text-right text-[11px] font-semibold text-[#a3161d]">
              <span className="font-cjk">合共</span> TOTAL HK$
            </td>
            <td className="px-2 text-right font-type text-[12.5px] font-bold">{fmt2(doc.statedTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="mt-2 text-[10px] text-[#7a2a2a]">Payment: settled by exchange of banknotes per purchase note of the same date.</div>
      <div className="mt-7 flex items-end justify-between">
        <div className="font-cjk text-[10px] text-[#7a2a2a]">
          多謝惠顧　Thank you
          <br />
          如有錯漏，請於三日內通知。
        </div>
        <div className="flex items-end gap-4">
          <div>
            <div className="h-9">
              <Signature variant={1} width={96} />
            </div>
            <div className="w-36 border-t border-[#a3161d]/60 pt-0.5 text-[10px] text-[#a3161d]">Authorised Signature</div>
          </div>
          <SquareChop chars={["獅山", "找換"].flatMap((s) => s.split(""))} rotate={-4} />
        </div>
      </div>
    </div>
  );
}

/* ---------------- まとめ ---------------- */

export function DocPaper({ doc, highlight, overlay }: DocRenderProps) {
  const p = PARTNERS[doc.partner];
  if (p.format === "A") {
    return doc.kind === "purchase" ? <HarbourStatement doc={doc} highlight={highlight} overlay={overlay} /> : <HarbourInvoice doc={doc} highlight={highlight} overlay={overlay} />;
  }
  return doc.kind === "purchase" ? <LionRockNote doc={doc} highlight={highlight} overlay={overlay} /> : <LionRockInvoice doc={doc} highlight={highlight} overlay={overlay} />;
}

/** 添付ファイルの見た目（PDF のスキャン／スマホ写真／ぼやけた写真）で包む */
export function DocumentImage({
  docId,
  quality,
  highlight,
  overlay,
  zoom = 1,
  footer,
}: {
  docId: string;
  quality: AttachmentQuality;
  highlight?: string[];
  overlay?: boolean;
  zoom?: number;
  footer?: ReactNode;
}) {
  const doc = DOCS[docId];
  const paper = <DocPaper doc={doc} highlight={highlight} overlay={overlay && quality !== "blurry"} />;

  if (quality === "pdf") {
    return (
      <div style={{ zoom }} className="mx-auto" >
        <div className="paper-scan mx-auto shadow-[0_2px_12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5" style={{ width: DOC_WIDTH }}>
          {paper}
        </div>
        {footer}
      </div>
    );
  }

  const blurry = quality === "blurry";
  return (
    <div style={{ zoom }} className="mx-auto">
      <div className="desk overflow-hidden rounded-md px-10 py-9" style={{ width: DOC_WIDTH + 80 }}>
        <div
          className={`paper photo-shadow relative mx-auto ${blurry ? "glare" : ""}`}
          style={{
            width: DOC_WIDTH,
            transform: blurry ? "perspective(1400px) rotateX(9deg) rotateY(-6deg) rotate(4deg) scale(0.94)" : "perspective(1600px) rotateX(2.5deg) rotate(-1.4deg)",
            filter: blurry ? "blur(2.1px) brightness(0.9) contrast(0.88) saturate(0.85)" : "brightness(0.985) contrast(1.02) sepia(0.06)",
          }}
        >
          {paper}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: blurry
                ? "radial-gradient(110% 80% at 70% 90%, rgba(0,0,0,0.38), transparent 60%)"
                : "radial-gradient(120% 90% at 20% 0%, rgba(255,255,255,0.12), transparent 50%), radial-gradient(140% 100% at 100% 100%, rgba(0,0,0,0.16), transparent 55%)",
            }}
          />
        </div>
      </div>
      {footer}
    </div>
  );
}
