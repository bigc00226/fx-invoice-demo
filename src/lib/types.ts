export type PartnerId = "harbour" | "lionrock";

/** 香港側書類の種類（弊社INVOICEは輸出入スプシから直接読むため別扱い） */
export type DocKind = "purchase" | "invoice";

export type Status = "OK" | "REVIEW" | "NG" | "PENDING";

export interface Partner {
  id: PartnerId;
  name: string;
  nameZh?: string;
  short: string;
  label: string;
  sender: string;
  format: "A" | "B";
  formatNote: string;
  dateFormat: string;
  exportFile: string;
  checkFile: string;
}

export interface HandInfo {
  kind: "correction" | "addition";
  /** 訂正の場合の印字値 */
  printedAmount?: number;
  printedHkd?: number;
}

export interface DocLine {
  id: string;
  /** 書類に書かれている通貨表記（原文） */
  raw: string;
  amount: number;
  rate: number;
  /** レートの単位（KRW は 1,000 あたり） */
  unit: number;
  hkd: number;
  note?: string;
  /** OCR の読取信頼度 0〜1 */
  conf: number;
  hand?: HandInfo;
}

export interface HKDoc {
  id: string;
  txId: string;
  kind: DocKind;
  partner: PartnerId;
  docNo: string;
  /** 書類に印字されている日付（原文） */
  dateText: string;
  ref: string;
  lines: DocLine[];
  statedTotal: number;
  handTotal?: number;
}

export interface OurInvoiceRow {
  code: string;
  /** 金種 → 枚数 */
  counts: Record<number, number>;
}

export interface OurInvoice {
  invoiceNo: string;
  sheetName: string;
  rows: OurInvoiceRow[];
}

export interface Transaction {
  id: string;
  partner: PartnerId;
  shipDate: string;
  ourInvoice: OurInvoice;
  purchaseDocId: string;
  invoiceDocId: string;
}

export type AttachmentQuality = "pdf" | "photo" | "blurry";

export interface Attachment {
  id: string;
  fileName: string;
  fileType: "pdf" | "jpg";
  sizeKb: number;
  docId: string;
  hash: string;
  quality: AttachmentQuality;
  /** 書類判別の確信度 */
  classifyConf: number;
}

export interface Email {
  id: string;
  messageId: string;
  partner: PartnerId;
  fromName: string;
  from: string;
  subject: string;
  /** 表示用の受信日時（JST） */
  date: string;
  body: string;
  attachments: Attachment[];
  /** 「再送メールを受信」操作で届くメール */
  resend?: boolean;
}

/* ---------- 状態（ブラウザに保存） ---------- */

export type ImportOutcome = "import" | "duplicate" | "fail";

export interface AttachmentResult {
  outcome: ImportOutcome;
  at: string;
  duplicateOfEmailId?: string;
}

export interface ImportLogEntry {
  at: string;
  emailId: string;
  attachmentId: string;
  outcome: ImportOutcome;
  detail: string;
}

export interface JudgeLogEntry {
  at: string;
  txId: string;
  status: Status;
  diff: number | null;
  reason: string;
  trigger: string;
}

export interface NotificationEntry {
  id: string;
  at: string;
  kind: "fail" | "NG" | "REVIEW";
  txId?: string;
  to: string;
  subject: string;
  body: string;
}

export interface CorrectionEntry {
  at: string;
  txId: string;
  field: string;
  before: string;
  after: string;
  by: string;
}

export interface ImportRun {
  at: string;
  searched: number;
  imported: number;
  duplicates: number;
  failed: number;
  skippedProcessed: number;
}

export type Resolution = "hand" | "printed" | "include" | "exclude";

export interface DictEntry {
  raw: string;
  code: string;
}

export interface Settings {
  okMax: number;
  reviewMax: number;
  rowTolerance: number;
  lowConf: number;
  failConf: number;
  jpyPerHkd: number;
  interval: string;
  notifyTo: string;
  notifyOn: { fail: boolean; NG: boolean; REVIEW: boolean };
  staffName: string;
  ocrEngine: "gemini" | "vision" | "drive";
  dictionary: DictEntry[];
}

export interface TxMeta {
  registeredAt: string;
  updatedAt: string;
}

export interface DemoState {
  version: number;
  processedMessageIds: string[];
  importedHashes: Record<string, string>;
  attachmentResults: Record<string, AttachmentResult>;
  resendAt: string | null;
  runs: ImportRun[];
  importLog: ImportLogEntry[];
  judgeLog: JudgeLogEntry[];
  notifications: NotificationEntry[];
  corrections: CorrectionEntry[];
  resolutions: Record<string, Resolution>;
  confirmed: Record<string, { by: string; at: string; comment?: string }>;
  txMeta: Record<string, TxMeta>;
  settings: Settings;
}
