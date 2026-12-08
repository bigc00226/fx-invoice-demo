import { DOCS, EMAILS, PARTNERS, findAttachment, getEmail, getTx } from "./data";
import { fmt2, fmtDateJa, fmtSigned0, fmtSigned2 } from "./format";
import { evaluateAll, issueSummary, type Evaluation } from "./reconcile";
import { normalizeCurrency } from "./currency";
import type {
  Attachment,
  DemoState,
  Email,
  HKDoc,
  ImportOutcome,
  NotificationEntry,
  Settings,
  Transaction,
} from "./types";

export const GMAIL_QUERY = "label:輸出入 has:attachment -label:照合/取込済み";

/** ぼやけた写真の OCR 全体信頼度（デモ用の固定値） */
export const BLURRY_CONF = 0.31;

export interface PlanItem {
  email: Email;
  att: Attachment;
  doc: HKDoc;
  tx: Transaction;
  outcome: ImportOutcome;
  duplicateOfEmailId?: string;
}

export interface ImportPlan {
  searched: number;
  skippedProcessed: number;
  emails: Email[];
  items: PlanItem[];
  touchedTx: string[];
}

export function availableEmails(state: Pick<DemoState, "resendAt">): Email[] {
  return EMAILS.filter((e) => !e.resend || state.resendAt !== null);
}

export function planImport(state: DemoState): ImportPlan {
  const avail = availableEmails(state);
  const fresh = avail.filter((e) => !state.processedMessageIds.includes(e.messageId));
  const hashes = new Map(Object.entries(state.importedHashes));
  const items: PlanItem[] = [];
  for (const email of fresh) {
    for (const att of email.attachments) {
      const doc = DOCS[att.docId];
      const tx = getTx(doc.txId) as Transaction;
      const prior = hashes.get(att.hash);
      if (prior) {
        items.push({ email, att, doc, tx, outcome: "duplicate", duplicateOfEmailId: findAttachment(prior)?.email.id });
        continue;
      }
      if (att.quality === "blurry") {
        items.push({ email, att, doc, tx, outcome: "fail" });
        continue;
      }
      hashes.set(att.hash, att.id);
      items.push({ email, att, doc, tx, outcome: "import" });
    }
  }
  const touchedTx = [...new Set(items.filter((i) => i.outcome !== "duplicate").map((i) => i.tx.id))];
  return {
    searched: avail.length,
    skippedProcessed: avail.length - fresh.length,
    emails: fresh,
    items,
    touchedTx,
  };
}

export function docKindJa(doc: HKDoc): string {
  return doc.kind === "purchase" ? "買取明細（輸出）" : "インボイス（輸入）";
}

export function statusJa(s: string): string {
  switch (s) {
    case "OK":
      return "OK";
    case "REVIEW":
      return "要確認";
    case "NG":
      return "NG";
    case "PENDING":
      return "書類待ち";
    case "CONFIRMED":
      return "確認済み";
    default:
      return s;
  }
}

function avgConf(doc: HKDoc): number {
  return doc.lines.reduce((s, l) => s + l.conf, 0) / doc.lines.length;
}

/* ---------------- 取込の進行ログ（画面のアニメーション用） ---------------- */

export interface PlanEvent {
  itemIndex: number | null;
  stage: number;
  level: "info" | "ok" | "warn" | "error" | "muted";
  text: string;
  done?: boolean;
}

export const STAGES = ["添付を取得", "二重取込チェック", "書類の種類を判別", "OCR 読取", "表記ゆれ・日付の補正", "シートへ書込"];

export function buildEvents(plan: ImportPlan, state: DemoState, after: Evaluation[]): PlanEvent[] {
  const ev: PlanEvent[] = [];
  const s = state.settings;
  ev.push({ itemIndex: null, stage: -1, level: "info", text: `Gmail を検索：${GMAIL_QUERY}` });
  ev.push({
    itemIndex: null,
    stage: -1,
    level: "muted",
    text: `該当 ${plan.searched} 件 ／ 未処理 ${plan.emails.length} 件（取込済みのメッセージID ${plan.skippedProcessed} 件はスキップ）`,
  });
  if (plan.items.length === 0) {
    ev.push({ itemIndex: null, stage: -1, level: "ok", text: "新しい書類はありませんでした。同じメールを二重に取り込むことはありません。", done: true });
    return ev;
  }

  const byPartner = new Map<string, Set<string>>();
  for (const id of plan.touchedTx) {
    const tx = getTx(id) as Transaction;
    const set = byPartner.get(tx.partner) ?? new Set<string>();
    set.add(tx.ourInvoice.sheetName);
    byPartner.set(tx.partner, set);
  }
  for (const [pid, sheets] of byPartner) {
    const p = PARTNERS[pid as keyof typeof PARTNERS];
    ev.push({
      itemIndex: null,
      stage: -1,
      level: "info",
      text: `輸出入スプシ「${p.exportFile}」のシート ${[...sheets].join("・")} から弊社INVOICEの数量を読込（スプシから直接読むため OCR の誤差なし）`,
    });
  }

  plan.items.forEach((it, idx) => {
    const p = PARTNERS[it.doc.partner];
    ev.push({
      itemIndex: idx,
      stage: 0,
      level: "muted",
      text: `${it.att.fileName}（${it.email.subject}）を取得 → Drive「輸出入書類/${p.short}/${it.tx.shipDate.slice(0, 7)}」に保存`,
    });
    if (it.outcome === "duplicate") {
      const orig = it.duplicateOfEmailId ? getEmail(it.duplicateOfEmailId) : undefined;
      ev.push({
        itemIndex: idx,
        stage: 1,
        level: "warn",
        text: `ファイルの指紋（ハッシュ ${it.att.hash.slice(0, 8)}）が ${orig?.date ?? "以前"} 受信のメールと一致 → 同じ書類のためスキップ`,
        done: true,
      });
      return;
    }
    ev.push({
      itemIndex: idx,
      stage: 1,
      level: "muted",
      text: `メッセージID・ハッシュ ${it.att.hash.slice(0, 8)} は未登録 → 取込を続行`,
    });
    ev.push({
      itemIndex: idx,
      stage: 2,
      level: it.att.classifyConf < 0.8 ? "warn" : "info",
      text: `書類の種類：${docKindJa(it.doc)}${it.att.classifyConf < 0.8 ? "の可能性" : ""}（確信度 ${Math.round(it.att.classifyConf * 100)}%）／ 取引先 ${p.short}（書式${p.format}）`,
    });
    if (it.outcome === "fail") {
      ev.push({
        itemIndex: idx,
        stage: 3,
        level: "error",
        text: `OCR：画像がぼやけていて読取信頼度 ${Math.round(BLURRY_CONF * 100)}%（基準 ${Math.round(s.failConf * 100)}% 未満）→ 読取失敗。担当者に通知します`,
        done: true,
      });
      return;
    }
    const hand = it.doc.lines.filter((l) => l.hand).length;
    ev.push({
      itemIndex: idx,
      stage: 3,
      level: hand ? "warn" : "info",
      text: `OCR：${it.doc.lines.length} 行（通貨・外貨額・レート・HKD額）と合計・日付・書類番号 ${it.doc.docNo} を読取　平均信頼度 ${Math.round(avgConf(it.doc) * 100)}%${hand ? `　手書きの訂正・追記を ${hand} か所検出` : ""}`,
    });
    const pairs = [
      ...new Set(
        it.doc.lines
          .map((l) => ({ raw: l.raw, code: normalizeCurrency(l.raw, s.dictionary) }))
          .filter((x) => x.code && x.code !== x.raw.toUpperCase())
          .map((x) => `${x.raw}→${x.code}`),
      ),
    ];
    const unknown = it.doc.lines.filter((l) => !normalizeCurrency(l.raw, s.dictionary)).map((l) => l.raw);
    ev.push({
      itemIndex: idx,
      stage: 4,
      level: unknown.length ? "warn" : "muted",
      text: `${pairs.length ? `表記ゆれを補正：${pairs.join("、")}` : "通貨表記の補正：なし"}${unknown.length ? `　未登録の表記：${unknown.join("、")}` : ""}　日付 ${it.doc.dateText} → ${fmtDateJa(it.tx.shipDate)}`,
    });
    ev.push({
      itemIndex: idx,
      stage: 5,
      level: "ok",
      text: `確認用シート「${p.checkFile}」のシート「${it.tx.ourInvoice.sheetName}」に書込`,
      done: true,
    });
  });

  for (const id of plan.touchedTx) {
    const e = after.find((x) => x.tx.id === id);
    if (!e) continue;
    const p = PARTNERS[e.tx.partner];
    if (e.status === "PENDING") {
      ev.push({ itemIndex: null, stage: 6, level: "warn", text: `照合：${p.short} ${fmtDateJa(e.tx.shipDate)} → 書類待ち（${e.pendingReason}）` });
    } else {
      ev.push({
        itemIndex: null,
        stage: 6,
        level: e.status === "OK" ? "ok" : e.status === "NG" ? "error" : "warn",
        text: `照合：${p.short} ${fmtDateJa(e.tx.shipDate)} → 差額 ${fmtSigned2(e.diff ?? 0)} HKD → ${statusJa(e.status)}${e.status !== "OK" ? `（${issueSummary(e)}）` : ""}`,
      });
    }
  }
  return ev;
}

/* ---------------- 通知メール ---------------- */

function notifyFail(it: PlanItem, s: Settings, at: string, n: number): NotificationEntry {
  const p = PARTNERS[it.doc.partner];
  return {
    id: `N${n}`,
    at,
    kind: "fail",
    txId: it.tx.id,
    to: s.notifyTo,
    subject: `【読取失敗】${p.short} ${fmtDateJa(it.tx.shipDate)} の書類を読み取れませんでした`,
    body: [
      `${s.staffName} 様`,
      "",
      "次の添付ファイルを読み取れませんでした。",
      "",
      `取引先　：${p.name}`,
      `メール　：${it.email.subject}（${it.email.date} 受信）`,
      `ファイル：${it.att.fileName}`,
      `理由　　：画像がぼやけていて、読取信頼度が ${Math.round(BLURRY_CONF * 100)}%（基準 ${Math.round(s.failConf * 100)}%）でした`,
      "",
      "対応のお願い",
      "・取引先に、書類の再送（PDF か、正面から撮った写真）を依頼してください。",
      "・再送されたメールは、次回の自動取込で読み込み、照合までやり直します。",
      "・急ぐ場合は、確認用シートに手入力することもできます。",
      "",
      "— 外貨インボイス照合システム（自動送信）",
    ].join("\n"),
  };
}

function notifyJudge(e: Evaluation, s: Settings, at: string, n: number): NotificationEntry {
  const p = PARTNERS[e.tx.partner];
  const label = e.status === "NG" ? "NG" : "要確認";
  const lines = e.issues.filter((i) => i.level !== "info").map((i) => `・${i.title}${i.detail ? `\n　${i.detail}` : ""}`);
  return {
    id: `N${n}`,
    at,
    kind: e.status === "NG" ? "NG" : "REVIEW",
    txId: e.tx.id,
    to: s.notifyTo,
    subject: `【${label}】${p.short} ${fmtDateJa(e.tx.shipDate)} の照合結果（差額 ${fmtSigned2(e.diff ?? 0)} HKD）`,
    body: [
      `${s.staffName} 様`,
      "",
      `${p.name} との ${fmtDateJa(e.tx.shipDate)} の取引を照合した結果、「${label}」になりました。`,
      "",
      `輸出 HKD 合計：${fmt2(e.exportTotal)}`,
      `輸入 HKD 合計：${fmt2(e.importTotal)}`,
      `差額　　　　　：${fmtSigned2(e.diff ?? 0)} HKD（${fmtSigned0(e.diffJpy ?? 0)} 円）`,
      "",
      "確認が必要な点",
      ...lines,
      "",
      "確認用シートで、色の付いたセルと原本を見比べてください。",
      "",
      "— 外貨インボイス照合システム（自動送信）",
    ].join("\n"),
  };
}

/* ---------------- 取込結果を状態に反映（reducer から使う純粋関数） ---------------- */

export function applyRun(state: DemoState, plan: ImportPlan, at: string): DemoState {
  const next: DemoState = {
    ...state,
    processedMessageIds: [...state.processedMessageIds, ...plan.emails.map((e) => e.messageId)],
    importedHashes: { ...state.importedHashes },
    attachmentResults: { ...state.attachmentResults },
    importLog: [...state.importLog],
    judgeLog: [...state.judgeLog],
    notifications: [...state.notifications],
    txMeta: { ...state.txMeta },
    runs: [
      ...state.runs,
      {
        at,
        searched: plan.searched,
        imported: plan.items.filter((i) => i.outcome === "import").length,
        duplicates: plan.items.filter((i) => i.outcome === "duplicate").length,
        failed: plan.items.filter((i) => i.outcome === "fail").length,
        skippedProcessed: plan.skippedProcessed,
      },
    ],
  };

  for (const it of plan.items) {
    next.attachmentResults[it.att.id] = { outcome: it.outcome, at, duplicateOfEmailId: it.duplicateOfEmailId };
    if (it.outcome === "import") next.importedHashes[it.att.hash] = it.att.id;
    const detail =
      it.outcome === "import"
        ? `${docKindJa(it.doc)} ${it.doc.docNo} を「${PARTNERS[it.doc.partner].checkFile} / ${it.tx.ourInvoice.sheetName}」に書込`
        : it.outcome === "duplicate"
          ? `同じファイル（ハッシュ一致）を ${getEmail(it.duplicateOfEmailId ?? "")?.date ?? "以前"} 受信分で取込済み`
          : `読取信頼度 ${Math.round(BLURRY_CONF * 100)}%（基準未満）。担当者に通知`;
    next.importLog.push({ at, emailId: it.email.id, attachmentId: it.att.id, outcome: it.outcome, detail });
  }

  const s = state.settings;
  let n = next.notifications.length + 1;
  for (const it of plan.items) {
    if (it.outcome === "fail" && s.notifyOn.fail) next.notifications.push(notifyFail(it, s, at, n++));
  }

  const evals = evaluateAll(next);
  for (const id of plan.touchedTx) {
    const e = evals.find((x) => x.tx.id === id);
    if (!e) continue;
    next.txMeta[id] = { registeredAt: next.txMeta[id]?.registeredAt ?? at, updatedAt: at };
    next.judgeLog.push({
      at,
      txId: id,
      status: e.status,
      diff: e.diff,
      reason: e.status === "PENDING" ? (e.pendingReason ?? "") : issueSummary(e) || "すべての照合項目が一致",
      trigger: "自動取込",
    });
    if ((e.status === "NG" && s.notifyOn.NG) || (e.status === "REVIEW" && s.notifyOn.REVIEW)) {
      next.notifications.push(notifyJudge(e, s, at, n++));
    }
  }
  return next;
}

/** 書類の原本として表示する添付ファイル（取込できたもの → 読取失敗したもの の順） */
export function attachmentForDoc(docId: string, state: Pick<DemoState, "attachmentResults">): Attachment | undefined {
  const all = EMAILS.flatMap((e) => e.attachments).filter((a) => a.docId === docId);
  return (
    all.find((a) => state.attachmentResults[a.id]?.outcome === "import") ??
    all.find((a) => state.attachmentResults[a.id]?.outcome === "fail")
  );
}
