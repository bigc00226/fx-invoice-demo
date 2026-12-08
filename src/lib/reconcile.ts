import { CURRENCIES, normalizeCurrency } from "./currency";
import { ATTACHMENT_DOCS, DOCS, PARTNERS, TRANSACTIONS } from "./data";
import { fmt0, fmt2, fmtSigned2, r2 } from "./format";
import type {
  DemoState,
  HandInfo,
  HKDoc,
  Resolution,
  Settings,
  Status,
  Transaction,
} from "./types";

/*
 * 照合ロジック本体。
 * 実際の納品物では GAS（Google Apps Script）で同じ計算を行います。
 *  1. 行ごとの検算    外貨額 × レート ＝ HKD額
 *  2. 合計の検算      明細の合計 ＝ 書類に書かれた合計
 *  3. 数量の照合      香港側の外貨額（同じ通貨は合算） ＝ 弊社INVOICE の数量
 *  4. HKD の照合      輸出 HKD 合計 − 輸入 HKD 合計 を判定基準と比べる
 */

export interface EvalLine {
  id: string;
  docId: string;
  index: number;
  raw: string;
  code: string | null;
  normalized: boolean;
  amount: number;
  rate: number;
  unit: number;
  hkd: number;
  calc: number;
  rowOk: boolean;
  conf: number;
  lowConf: boolean;
  note?: string;
  hand?: HandInfo;
  choice?: Resolution;
  excluded: boolean;
  usesPrinted: boolean;
}

export interface QtyRow {
  key: string;
  code: string | null;
  label: string;
  ours: number | null;
  theirs: number;
  diff: number;
  lineIds: string[];
  /** 香港側の 1 通貨あたり HKD（数量差を HKD に直すため） */
  hkdPerUnit: number | null;
}

export type IssueLevel = "error" | "warn" | "info";

export interface Issue {
  level: IssueLevel;
  kind:
    | "pending"
    | "unknown"
    | "hand"
    | "qty"
    | "row"
    | "total"
    | "lowconf"
    | "diff"
    | "normalized"
    | "dupe"
    | "ok"
    | "resolved";
  title: string;
  detail?: string;
  short?: string;
  lineIds?: string[];
}

export type Display = Status | "CONFIRMED";

export interface Evaluation {
  tx: Transaction;
  hasPurchase: boolean;
  hasInvoice: boolean;
  purchaseFailed: boolean;
  status: Status;
  display: Display;
  pendingReason?: string;
  exportLines: EvalLine[];
  importLines: EvalLine[];
  qty: QtyRow[];
  exportTotal: number;
  importTotal: number;
  exportStated: number | null;
  exportStatedHand: boolean;
  exportStatedOk: boolean;
  importStated: number | null;
  importStatedOk: boolean;
  diff: number | null;
  diffJpy: number | null;
  qtyEffect: number;
  residual: number | null;
  baseStatus: Status | null;
  issues: Issue[];
  handLines: EvalLine[];
  unresolvedHand: string[];
  altPrinted?: { diff: number; status: Status };
  confirmed?: { by: string; at: string; comment?: string };
}

export interface DocState {
  available: Set<string>;
  failed: Set<string>;
}

export function getDocState(state: Pick<DemoState, "attachmentResults">): DocState {
  const available = new Set<string>();
  const failed = new Set<string>();
  for (const [attId, res] of Object.entries(state.attachmentResults)) {
    const docId = ATTACHMENT_DOCS[attId];
    if (!docId) continue;
    if (res.outcome === "import") available.add(docId);
    if (res.outcome === "fail") failed.add(docId);
  }
  for (const d of available) failed.delete(d);
  return { available, failed };
}

export function judgeDiff(diff: number, s: Settings): Status {
  const a = Math.abs(diff);
  if (a <= s.okMax + 1e-9) return "OK";
  if (a <= s.reviewMax + 1e-9) return "REVIEW";
  return "NG";
}

const RANK: Record<Status, number> = { OK: 0, REVIEW: 1, NG: 2, PENDING: 3 };
function worst(a: Status, b: Status): Status {
  return RANK[a] >= RANK[b] ? a : b;
}

function buildLines(doc: HKDoc, settings: Settings, resolutions: Record<string, Resolution>): EvalLine[] {
  return doc.lines.map((l, i) => {
    const code = normalizeCurrency(l.raw, settings.dictionary);
    const choice = resolutions[l.id];
    let amount = l.amount;
    let hkd = l.hkd;
    let excluded = false;
    let usesPrinted = false;
    if (l.hand?.kind === "correction" && choice === "printed") {
      amount = l.hand.printedAmount ?? amount;
      hkd = l.hand.printedHkd ?? hkd;
      usesPrinted = true;
    }
    if (l.hand?.kind === "addition" && choice === "exclude") excluded = true;
    const calc = r2((amount * l.rate) / l.unit);
    return {
      id: l.id,
      docId: doc.id,
      index: i + 1,
      raw: l.raw,
      code,
      normalized: code !== null && code !== l.raw.trim().toUpperCase(),
      amount,
      rate: l.rate,
      unit: l.unit,
      hkd,
      calc,
      rowOk: Math.abs(calc - hkd) <= settings.rowTolerance + 1e-9,
      conf: l.conf,
      lowConf: !l.hand && l.conf < settings.lowConf,
      note: l.note,
      hand: l.hand,
      choice,
      excluded,
      usesPrinted,
    };
  });
}

function sumHkd(lines: EvalLine[]): number {
  return r2(lines.filter((l) => !l.excluded).reduce((s, l) => s + l.hkd, 0));
}

export function ourQuantities(tx: Transaction): Map<string, number> {
  const m = new Map<string, number>();
  for (const row of tx.ourInvoice.rows) {
    const q = Object.entries(row.counts).reduce((s, [d, c]) => s + Number(d) * c, 0);
    m.set(row.code, (m.get(row.code) ?? 0) + q);
  }
  return m;
}

function buildQty(tx: Transaction, exportLines: EvalLine[]): QtyRow[] {
  const ours = ourQuantities(tx);
  const theirs = new Map<string, { amount: number; hkd: number; lineIds: string[]; code: string | null; label: string }>();
  for (const l of exportLines) {
    if (l.excluded) continue;
    const key = l.code ?? `?${l.raw}`;
    const cur = theirs.get(key) ?? { amount: 0, hkd: 0, lineIds: [], code: l.code, label: l.code ?? l.raw };
    cur.amount += l.amount;
    cur.hkd += l.hkd;
    cur.lineIds.push(l.id);
    theirs.set(key, cur);
  }
  const order = [...CURRENCIES.map((c) => c.code)];
  const keys = new Set<string>([...ours.keys(), ...theirs.keys()]);
  const sorted = [...keys].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return sorted.map((key) => {
    const t = theirs.get(key);
    const o = ours.has(key) ? (ours.get(key) as number) : null;
    const th = t?.amount ?? 0;
    return {
      key,
      code: t ? t.code : key,
      label: t?.label ?? key,
      ours: o,
      theirs: th,
      diff: th - (o ?? 0),
      lineIds: t?.lineIds ?? [],
      hkdPerUnit: t && t.amount > 0 ? t.hkd / t.amount : null,
    };
  });
}

export function evaluateTx(
  tx: Transaction,
  state: Pick<DemoState, "settings" | "resolutions" | "confirmed">,
  docState: DocState,
): Evaluation | null {
  const { settings, resolutions } = state;
  const pDoc = DOCS[tx.purchaseDocId];
  const iDoc = DOCS[tx.invoiceDocId];
  const hasPurchase = docState.available.has(pDoc.id);
  const hasInvoice = docState.available.has(iDoc.id);
  const purchaseFailed = !hasPurchase && docState.failed.has(pDoc.id);
  if (!hasPurchase && !hasInvoice && !purchaseFailed) return null;

  const exportLines = hasPurchase ? buildLines(pDoc, settings, resolutions) : [];
  const importLines = hasInvoice ? buildLines(iDoc, settings, resolutions) : [];
  const exportTotal = sumHkd(exportLines);
  const importTotal = sumHkd(importLines);

  const handLines = exportLines.filter((l) => l.hand);
  const unresolvedHand = handLines.filter((l) => !l.choice).map((l) => l.id);
  const handInEffect = handLines.some(
    (l) => (l.hand?.kind === "correction" && !l.usesPrinted) || (l.hand?.kind === "addition" && !l.excluded),
  );
  const exportStatedHand = hasPurchase && pDoc.handTotal != null && handInEffect;
  const exportStated = hasPurchase ? (exportStatedHand ? (pDoc.handTotal as number) : pDoc.statedTotal) : null;
  const exportStatedOk = exportStated == null || Math.abs(exportStated - exportTotal) <= settings.rowTolerance;
  const importStated = hasInvoice ? iDoc.statedTotal : null;
  const importStatedOk = importStated == null || Math.abs(importStated - importTotal) <= settings.rowTolerance;

  const qty = hasPurchase ? buildQty(tx, exportLines) : [];
  const qtyEffect = r2(
    qty.reduce((s, q) => (q.diff !== 0 && q.hkdPerUnit != null && q.ours != null ? s + q.diff * q.hkdPerUnit : s), 0),
  );

  const issues: Issue[] = [];
  let pendingReason: string | undefined;
  if (!hasPurchase || !hasInvoice) {
    pendingReason = purchaseFailed
      ? "買取明細を読み取れませんでした（再送待ち）"
      : !hasPurchase
        ? "買取明細（輸出）がまだ届いていません"
        : "インボイス（輸入）がまだ届いていません";
    issues.push({ level: "warn", kind: "pending", title: pendingReason, short: purchaseFailed ? "読取失敗" : "書類待ち" });
  }

  const unknown = [...exportLines, ...importLines].filter((l) => l.code === null);
  for (const l of unknown) {
    issues.push({
      level: "warn",
      kind: "unknown",
      title: `未登録の通貨表記「${l.raw}」があります`,
      detail: "設定の「表記ゆれ辞書」に追加すると、次回から自動で通貨コードに直します。",
      short: `未登録表記(${l.raw})`,
      lineIds: [l.id],
    });
  }

  for (const l of handLines) {
    if (l.choice) continue;
    const title =
      l.hand?.kind === "correction"
        ? `${l.code ?? l.raw} の外貨額に手書きの訂正があります`
        : `${l.code ?? l.raw} の行が手書きで追加されています`;
    issues.push({
      level: "warn",
      kind: "hand",
      title,
      detail: "手書きの部分は、人が確認して確定するまで OK にしません。",
      short: "手書きあり",
      lineIds: [l.id],
    });
  }

  for (const q of qty) {
    if (q.diff === 0 || q.code === null) continue;
    const effect = q.hkdPerUnit != null && q.ours != null ? ` ≒ ${fmtSigned2(r2(q.diff * q.hkdPerUnit))} HKD` : "";
    issues.push({
      level: "warn",
      kind: "qty",
      title: `数量不一致：${q.label}　弊社INVOICE ${q.ours == null ? "記載なし" : fmt0(q.ours)} ／ 買取明細 ${fmt0(q.theirs)}`,
      detail: `差 ${q.diff > 0 ? "+" : "−"}${fmt0(Math.abs(q.diff))} ${q.label}${effect}`,
      short: `数量不一致(${q.label})`,
      lineIds: q.lineIds,
    });
  }

  for (const l of [...exportLines, ...importLines]) {
    if (l.rowOk || l.excluded) continue;
    issues.push({
      level: "warn",
      kind: "row",
      title: `検算不一致：${l.code ?? l.raw} の「外貨額 × レート」と HKD額が合いません`,
      detail: `計算 ${fmt2(l.calc)} ／ 書類 ${fmt2(l.hkd)}`,
      short: "行の検算不一致",
      lineIds: [l.id],
    });
  }

  if (!exportStatedOk && exportStated != null) {
    issues.push({
      level: "warn",
      kind: "total",
      title: "買取明細の合計が、明細行の合計と一致しません",
      detail: `書類の合計 ${fmt2(exportStated)} ／ 明細の合計 ${fmt2(exportTotal)}（差 ${fmt2(Math.abs(exportStated - exportTotal))}）`,
      short: "合計不一致(買取明細)",
    });
  }
  if (!importStatedOk && importStated != null) {
    issues.push({
      level: "warn",
      kind: "total",
      title: "インボイスに書かれた合計が、明細行の合計と一致しません",
      detail: `書類の合計 ${fmt2(importStated)} ／ 明細の合計 ${fmt2(importTotal)}（差 ${fmt2(r2(Math.abs(importStated - importTotal)))}）。照合には明細の合計を使います。`,
      short: "合計不一致(インボイス)",
    });
  }

  for (const l of [...exportLines, ...importLines]) {
    if (!l.lowConf) continue;
    issues.push({
      level: "warn",
      kind: "lowconf",
      title: `${l.code ?? l.raw} の読取信頼度が低めです（${Math.round(l.conf * 100)}%）`,
      short: "読取信頼度低",
      lineIds: [l.id],
    });
  }

  let diff: number | null = null;
  let diffJpy: number | null = null;
  let baseStatus: Status | null = null;
  let residual: number | null = null;
  if (hasPurchase && hasInvoice) {
    diff = r2(exportTotal - importTotal);
    diffJpy = Math.round(diff * settings.jpyPerHkd);
    baseStatus = judgeDiff(diff, settings);
    residual = qtyEffect !== 0 ? r2(diff - qtyEffect) : null;
    if (baseStatus === "OK") {
      issues.push({
        level: "info",
        kind: "ok",
        title: `差額 ${fmtSigned2(diff)} HKD は OK の範囲（±${fmt0(settings.okMax)} HKD 以内）です`,
      });
    } else {
      issues.unshift({
        level: baseStatus === "NG" ? "error" : "warn",
        kind: "diff",
        title: `差額 ${fmtSigned2(diff)} HKD が ${baseStatus === "NG" ? `NG の基準（±${fmt0(settings.reviewMax)} HKD 超）` : `OK の範囲（±${fmt0(settings.okMax)} HKD）`}を超えています`,
        detail:
          residual != null
            ? `うち ${fmtSigned2(qtyEffect)} HKD は数量の差で説明できます。数量の差を除いた差額は ${fmtSigned2(residual)} HKD です。`
            : undefined,
        short: `差額${baseStatus === "NG" ? "NG" : "要確認"}`,
      });
    }
  }

  const normalized = [...exportLines, ...importLines].filter((l) => l.normalized);
  if (normalized.length) {
    const pairs = [...new Set(normalized.map((l) => `${l.raw}→${l.code}`))];
    issues.push({
      level: "info",
      kind: "normalized",
      title: `表記ゆれを補正しました：${pairs.join("、")}`,
      lineIds: normalized.map((l) => l.id),
    });
  }
  for (const q of qty) {
    if (q.lineIds.length > 1) {
      const parts = exportLines.filter((l) => q.lineIds.includes(l.id)).map((l) => fmt0(l.amount));
      issues.push({
        level: "info",
        kind: "dupe",
        title: `同じ通貨が${q.lineIds.length}行あります：${q.label}（${parts.join(" ＋ ")}）を合算して数量を照合`,
        lineIds: q.lineIds,
      });
    }
  }
  for (const l of handLines) {
    if (!l.choice) continue;
    const what =
      l.choice === "hand"
        ? "手書きの値を採用"
        : l.choice === "printed"
          ? "印字の値を採用"
          : l.choice === "include"
            ? "手書きの追加行を含める"
            : "手書きの追加行を除外";
    issues.push({ level: "info", kind: "resolved", title: `${l.code ?? l.raw}：${what}（人が確認済み）`, lineIds: [l.id] });
  }

  let status: Status;
  if (pendingReason) {
    status = "PENDING";
  } else {
    status = baseStatus ?? "OK";
    if (issues.some((i) => i.level === "warn")) status = worst(status, "REVIEW");
    if (issues.some((i) => i.level === "error")) status = "NG";
  }

  let altPrinted: Evaluation["altPrinted"];
  if (handLines.length && hasPurchase && hasInvoice) {
    const printedLines = exportLines.map((l) => {
      if (l.hand?.kind === "correction") {
        return { ...l, amount: l.hand.printedAmount ?? l.amount, hkd: l.hand.printedHkd ?? l.hkd, excluded: false };
      }
      if (l.hand?.kind === "addition") return { ...l, excluded: true };
      return l;
    });
    const d = r2(sumHkd(printedLines) - importTotal);
    altPrinted = { diff: d, status: judgeDiff(d, settings) };
  }

  const confirmed = state.confirmed[tx.id];
  const display: Display = status === "REVIEW" && confirmed && unresolvedHand.length === 0 ? "CONFIRMED" : status;

  return {
    tx,
    hasPurchase,
    hasInvoice,
    purchaseFailed,
    status,
    display,
    pendingReason,
    exportLines,
    importLines,
    qty,
    exportTotal,
    importTotal,
    exportStated,
    exportStatedHand,
    exportStatedOk,
    importStated,
    importStatedOk,
    diff,
    diffJpy,
    qtyEffect,
    residual,
    baseStatus,
    issues,
    handLines,
    unresolvedHand,
    altPrinted,
    confirmed,
  };
}

export function issueSummary(ev: Evaluation): string {
  const shorts = ev.issues.filter((i) => i.level !== "info" && i.short).map((i) => i.short as string);
  return [...new Set(shorts)].join("・");
}

export function evaluateAll(
  state: Pick<DemoState, "settings" | "resolutions" | "confirmed" | "attachmentResults">,
): Evaluation[] {
  const ds = getDocState(state);
  return TRANSACTIONS.map((t) => evaluateTx(t, state, ds)).filter((e): e is Evaluation => e !== null);
}

export function partnerOf(ev: Evaluation) {
  return PARTNERS[ev.tx.partner];
}
