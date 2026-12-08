import type { Email, HKDoc, Partner, PartnerId, Transaction } from "./types";

/*
 * デモ用のサンプルデータです。取引先名・住所・書類番号・金額はすべて架空です。
 * 金額は「外貨額 × レート ＝ HKD額」がすべて成り立つように作っています。
 */

export const PARTNERS: Record<PartnerId, Partner> = {
  harbour: {
    id: "harbour",
    name: "Harbour Exchange Ltd.",
    short: "Harbour Exchange",
    label: "輸出入/Harbour Exchange",
    sender: "accounts@harbour-exchange.example",
    format: "A",
    formatNote: "英語の表形式。通貨は略号（RMB・NTB・WON）で記載",
    dateFormat: "12-Nov-2026（日-月名-年）",
    exportFile: "輸出入_Harbour Exchange",
    checkFile: "照合_Harbour Exchange",
  },
  lionrock: {
    id: "lionrock",
    name: "Lion Rock Money Changer Ltd.",
    nameZh: "獅山找換有限公司",
    short: "Lion Rock",
    label: "輸出入/Lion Rock",
    sender: "docs@lionrock-mc.example",
    format: "B",
    formatNote: "繁体字と英語を併記。通貨は名称（KOREAN WON など）で記載",
    dateFormat: "03/12/2026（日/月/年）",
    exportFile: "輸出入_Lion Rock",
    checkFile: "照合_Lion Rock",
  },
};

export const PARTNER_IDS: PartnerId[] = ["harbour", "lionrock"];

/* ---------------- 香港側の書類 ---------------- */

export const DOCS: Record<string, HKDoc> = {
  /* T1 Harbour 2026-11-12 */
  "t1-p": {
    id: "t1-p",
    txId: "T1",
    kind: "purchase",
    partner: "harbour",
    docNo: "HE-PS-261112-03",
    dateText: "12-Nov-2026",
    ref: "IB-261112-HE",
    statedTotal: 1204035,
    lines: [
      { id: "t1-p-1", raw: "RMB", amount: 250000, rate: 1.0835, unit: 1, hkd: 270875, conf: 0.99 },
      { id: "t1-p-2", raw: "WON", amount: 38000000, rate: 5.42, unit: 1000, hkd: 205960, conf: 0.98 },
      { id: "t1-p-3", raw: "NTB", amount: 1200000, rate: 0.2448, unit: 1, hkd: 293760, conf: 0.98 },
      { id: "t1-p-4", raw: "THB", amount: 900000, rate: 0.2391, unit: 1, hkd: 215190, conf: 0.99 },
      { id: "t1-p-5", raw: "SGD", amount: 18000, rate: 5.985, unit: 1, hkd: 107730, conf: 0.99 },
      { id: "t1-p-6", raw: "MYR", amount: 60000, rate: 1.842, unit: 1, hkd: 110520, conf: 0.97 },
    ],
  },
  "t1-i": {
    id: "t1-i",
    txId: "T1",
    kind: "invoice",
    partner: "harbour",
    docNo: "HE-INV-26-0418",
    dateText: "12-Nov-2026",
    ref: "IB-261112-HE",
    statedTotal: 1204023,
    lines: [
      { id: "t1-i-1", raw: "USD", amount: 120000, rate: 7.7865, unit: 1, hkd: 934380, conf: 0.99 },
      { id: "t1-i-2", raw: "EUR", amount: 30000, rate: 8.9881, unit: 1, hkd: 269643, conf: 0.99 },
    ],
  },

  /* T2 Harbour 2026-11-26（同じ通貨が2行） */
  "t2-p": {
    id: "t2-p",
    txId: "T2",
    kind: "purchase",
    partner: "harbour",
    docNo: "HE-PS-261126-01",
    dateText: "26-Nov-2026",
    ref: "IB-261126-HE",
    statedTotal: 825248,
    lines: [
      { id: "t2-p-1", raw: "RMB", amount: 180000, rate: 1.0841, unit: 1, hkd: 195138, conf: 0.99 },
      { id: "t2-p-2", raw: "NTB", amount: 800000, rate: 0.2452, unit: 1, hkd: 196160, conf: 0.98 },
      { id: "t2-p-3", raw: "WON", amount: 25000000, rate: 5.43, unit: 1000, hkd: 135750, conf: 0.98 },
      { id: "t2-p-4", raw: "USD", amount: 20000, rate: 7.775, unit: 1, hkd: 155500, note: "LARGE ($100)", conf: 0.99 },
      { id: "t2-p-5", raw: "USD", amount: 3000, rate: 7.65, unit: 1, hkd: 22950, note: "SMALL", conf: 0.97 },
      { id: "t2-p-6", raw: "THB", amount: 500000, rate: 0.2395, unit: 1, hkd: 119750, conf: 0.99 },
    ],
  },
  "t2-i": {
    id: "t2-i",
    txId: "T2",
    kind: "invoice",
    partner: "harbour",
    docNo: "HE-INV-26-0431",
    dateText: "27-Nov-2026",
    ref: "IB-261126-HE",
    statedTotal: 825228.9,
    lines: [
      { id: "t2-i-1", raw: "EUR", amount: 50000, rate: 9.005, unit: 1, hkd: 450250, conf: 0.99 },
      { id: "t2-i-2", raw: "GBP", amount: 20000, rate: 10.312, unit: 1, hkd: 206240, conf: 0.99 },
      { id: "t2-i-3", raw: "AUD", amount: 33000, rate: 5.1133, unit: 1, hkd: 168738.9, conf: 0.98 },
    ],
  },

  /* T3 Lion Rock 2026-12-03（写真・手書きの訂正と追記） */
  "t3-p": {
    id: "t3-p",
    txId: "T3",
    kind: "purchase",
    partner: "lionrock",
    docNo: "LR-PN-1203-02",
    dateText: "03/12/2026",
    ref: "IB-261203-LR",
    statedTotal: 1150610,
    handTotal: 1214430,
    lines: [
      { id: "t3-p-1", raw: "CHINESE YUAN", amount: 300000, rate: 1.0828, unit: 1, hkd: 324840, conf: 0.95 },
      {
        id: "t3-p-2",
        raw: "KOREAN WON",
        amount: 32000000,
        rate: 5.41,
        unit: 1000,
        hkd: 173120,
        conf: 0.74,
        hand: { kind: "correction", printedAmount: 30000000, printedHkd: 162300 },
      },
      { id: "t3-p-3", raw: "NT DOLLAR", amount: 1500000, rate: 0.2446, unit: 1, hkd: 366900, conf: 0.94 },
      { id: "t3-p-4", raw: "S'PORE DOLLAR", amount: 25000, rate: 5.978, unit: 1, hkd: 149450, conf: 0.93 },
      { id: "t3-p-5", raw: "MALAYSIA RINGGIT", amount: 80000, rate: 1.839, unit: 1, hkd: 147120, conf: 0.94 },
      {
        id: "t3-p-6",
        raw: "PESO",
        amount: 400000,
        rate: 0.1325,
        unit: 1,
        hkd: 53000,
        conf: 0.68,
        hand: { kind: "addition" },
      },
    ],
  },
  "t3-i": {
    id: "t3-i",
    txId: "T3",
    kind: "invoice",
    partner: "lionrock",
    docNo: "LR/INV/2026/233",
    dateText: "03/12/2026",
    ref: "IB-261203-LR",
    statedTotal: 1214426,
    lines: [
      { id: "t3-i-1", raw: "US DOLLAR", amount: 100000, rate: 7.788, unit: 1, hkd: 778800, conf: 0.95 },
      { id: "t3-i-2", raw: "EURO", amount: 25000, rate: 9.019, unit: 1, hkd: 225475, conf: 0.94 },
      { id: "t3-i-3", raw: "SWISS FRANC", amount: 23000, rate: 9.137, unit: 1, hkd: 210151, conf: 0.93 },
    ],
  },

  /* T4 Lion Rock 2026-12-07（EUR の数量不一致・インボイス合計の誤記） */
  "t4-p": {
    id: "t4-p",
    txId: "T4",
    kind: "purchase",
    partner: "lionrock",
    docNo: "LR-PN-1207-01",
    dateText: "07/12/2026",
    ref: "IB-261207-LR",
    statedTotal: 626375,
    lines: [
      { id: "t4-p-1", raw: "CHINESE YUAN", amount: 200000, rate: 1.083, unit: 1, hkd: 216600, conf: 0.98 },
      { id: "t4-p-2", raw: "EURO", amount: 15000, rate: 8.965, unit: 1, hkd: 134475, conf: 0.98 },
      { id: "t4-p-3", raw: "KOREAN WON", amount: 20000000, rate: 5.4, unit: 1000, hkd: 108000, conf: 0.97 },
      { id: "t4-p-4", raw: "THAI BAHT", amount: 700000, rate: 0.239, unit: 1, hkd: 167300, conf: 0.98 },
    ],
  },
  "t4-i": {
    id: "t4-i",
    txId: "T4",
    kind: "invoice",
    partner: "lionrock",
    docNo: "LR/INV/2026/241",
    dateText: "07/12/2026",
    ref: "IB-261207-LR",
    statedTotal: 653290.5,
    lines: [
      { id: "t4-i-1", raw: "US DOLLAR", amount: 70000, rate: 7.787, unit: 1, hkd: 545090, conf: 0.98 },
      { id: "t4-i-2", raw: "S'PORE DOLLAR", amount: 18050, rate: 5.99, unit: 1, hkd: 108119.5, conf: 0.97 },
    ],
  },

  /* T5 Harbour 2026-12-08（写真がぼやけて読取失敗 → 再送） */
  "t5-p": {
    id: "t5-p",
    txId: "T5",
    kind: "purchase",
    partner: "harbour",
    docNo: "HE-PS-261208-02",
    dateText: "08-Dec-2026",
    ref: "IB-261208-HE",
    statedTotal: 713536,
    lines: [
      { id: "t5-p-1", raw: "RMB", amount: 220000, rate: 1.0838, unit: 1, hkd: 238436, conf: 0.99 },
      { id: "t5-p-2", raw: "NTB", amount: 900000, rate: 0.245, unit: 1, hkd: 220500, conf: 0.98 },
      { id: "t5-p-3", raw: "WON", amount: 30000000, rate: 5.42, unit: 1000, hkd: 162600, conf: 0.98 },
      { id: "t5-p-4", raw: "MYR", amount: 50000, rate: 1.84, unit: 1, hkd: 92000, conf: 0.98 },
    ],
  },
  "t5-i": {
    id: "t5-i",
    txId: "T5",
    kind: "invoice",
    partner: "harbour",
    docNo: "HE-INV-26-0447",
    dateText: "08-Dec-2026",
    ref: "IB-261208-HE",
    statedTotal: 713413.5,
    lines: [
      { id: "t5-i-1", raw: "USD", amount: 70000, rate: 7.786, unit: 1, hkd: 545020, conf: 0.99 },
      { id: "t5-i-2", raw: "EUR", amount: 18700, rate: 9.005, unit: 1, hkd: 168393.5, conf: 0.99 },
    ],
  },
};

/* ---------------- 取引（弊社INVOICE は輸出入スプシの1シート） ---------------- */

export const TRANSACTIONS: Transaction[] = [
  {
    id: "T1",
    partner: "harbour",
    shipDate: "2026-11-12",
    purchaseDocId: "t1-p",
    invoiceDocId: "t1-i",
    ourInvoice: {
      invoiceNo: "IB-261112-HE",
      sheetName: "2026-11-12",
      rows: [
        { code: "CNY", counts: { 100: 2300, 50: 300, 20: 200, 10: 100 } },
        { code: "KRW", counts: { 50000: 600, 10000: 700, 5000: 200 } },
        { code: "TWD", counts: { 1000: 1000, 500: 300, 100: 500 } },
        { code: "SGD", counts: { 100: 150, 50: 50, 10: 50 } },
        { code: "THB", counts: { 1000: 800, 500: 150, 100: 250 } },
        { code: "MYR", counts: { 100: 500, 50: 150, 20: 125 } },
      ],
    },
  },
  {
    id: "T2",
    partner: "harbour",
    shipDate: "2026-11-26",
    purchaseDocId: "t2-p",
    invoiceDocId: "t2-i",
    ourInvoice: {
      invoiceNo: "IB-261126-HE",
      sheetName: "2026-11-26",
      rows: [
        { code: "CNY", counts: { 100: 1700, 50: 200 } },
        { code: "USD", counts: { 100: 200, 20: 100, 10: 60, 5: 80 } },
        { code: "KRW", counts: { 50000: 400, 10000: 500 } },
        { code: "TWD", counts: { 1000: 700, 500: 200 } },
        { code: "THB", counts: { 1000: 450, 500: 100 } },
      ],
    },
  },
  {
    id: "T3",
    partner: "lionrock",
    shipDate: "2026-12-03",
    purchaseDocId: "t3-p",
    invoiceDocId: "t3-i",
    ourInvoice: {
      invoiceNo: "IB-261203-LR",
      sheetName: "2026-12-03",
      rows: [
        { code: "CNY", counts: { 100: 2800, 50: 400 } },
        { code: "KRW", counts: { 50000: 560, 10000: 400 } },
        { code: "TWD", counts: { 1000: 1300, 500: 400 } },
        { code: "SGD", counts: { 1000: 10, 100: 120, 50: 60 } },
        { code: "MYR", counts: { 100: 700, 50: 200 } },
        { code: "PHP", counts: { 1000: 350, 500: 100 } },
      ],
    },
  },
  {
    id: "T4",
    partner: "lionrock",
    shipDate: "2026-12-07",
    purchaseDocId: "t4-p",
    invoiceDocId: "t4-i",
    ourInvoice: {
      invoiceNo: "IB-261207-LR",
      sheetName: "2026-12-07",
      rows: [
        { code: "CNY", counts: { 100: 1900, 50: 200 } },
        { code: "EUR", counts: { 100: 120, 50: 100, 20: 50 } },
        { code: "KRW", counts: { 50000: 300, 10000: 500 } },
        { code: "THB", counts: { 1000: 600, 500: 200 } },
      ],
    },
  },
  {
    id: "T5",
    partner: "harbour",
    shipDate: "2026-12-08",
    purchaseDocId: "t5-p",
    invoiceDocId: "t5-i",
    ourInvoice: {
      invoiceNo: "IB-261208-HE",
      sheetName: "2026-12-08",
      rows: [
        { code: "CNY", counts: { 100: 2000, 50: 400 } },
        { code: "KRW", counts: { 50000: 500, 10000: 500 } },
        { code: "TWD", counts: { 1000: 800, 500: 200 } },
        { code: "MYR", counts: { 100: 400, 50: 200 } },
      ],
    },
  },
];

export function getTx(id: string): Transaction | undefined {
  return TRANSACTIONS.find((t) => t.id === id);
}

/* ---------------- 受信メール ---------------- */

export const EMAILS: Email[] = [
  {
    id: "E1",
    messageId: "<18c2f1a07b3e@harbour-exchange.example>",
    partner: "harbour",
    fromName: "Harbour Exchange Accounts",
    from: "accounts@harbour-exchange.example",
    subject: "Purchase Statement & Invoice - 12 Nov 2026",
    date: "2026/11/12 18:42",
    body:
      "Dear Interbank team,\n\nPlease find attached the purchase statement and the invoice for today's shipment (Your ref: IB-261112-HE).\n\nBest regards,\nAccounts Department\nHarbour Exchange Ltd.",
    attachments: [
      { id: "A1", fileName: "PS_20261112.pdf", fileType: "pdf", sizeKb: 184, docId: "t1-p", hash: "9f2c4a7e1b3d58c0", quality: "pdf", classifyConf: 0.98 },
      { id: "A2", fileName: "INV_HE-0418.pdf", fileType: "pdf", sizeKb: 142, docId: "t1-i", hash: "4be81d09c6a2f713", quality: "pdf", classifyConf: 0.99 },
    ],
  },
  {
    id: "E2",
    messageId: "<18c97d2e4410@harbour-exchange.example>",
    partner: "harbour",
    fromName: "Harbour Exchange Accounts",
    from: "accounts@harbour-exchange.example",
    subject: "Purchase Statement - 26 Nov 2026",
    date: "2026/11/26 19:05",
    body:
      "Dear Interbank team,\n\nAttached is the purchase statement for the 26 Nov shipment (Your ref: IB-261126-HE).\nUSD was split into large and small notes as usual.\nThe invoice will follow tomorrow.\n\nBest regards,\nAccounts Department\nHarbour Exchange Ltd.",
    attachments: [
      { id: "A3", fileName: "PS_20261126.pdf", fileType: "pdf", sizeKb: 191, docId: "t2-p", hash: "c07a3e5f92d14b68", quality: "pdf", classifyConf: 0.98 },
    ],
  },
  {
    id: "E3",
    messageId: "<18c9b40aa71c@harbour-exchange.example>",
    partner: "harbour",
    fromName: "Harbour Exchange Accounts",
    from: "accounts@harbour-exchange.example",
    subject: "Invoice for 26 Nov shipment",
    date: "2026/11/27 11:20",
    body:
      "Dear Interbank team,\n\nSorry for the delay. Please find the invoice for the 26 Nov shipment attached.\n\nBest regards,\nAccounts Department\nHarbour Exchange Ltd.",
    attachments: [
      { id: "A4", fileName: "INV_HE-0431.pdf", fileType: "pdf", sizeKb: 138, docId: "t2-i", hash: "71d5be20a8f3c94e", quality: "pdf", classifyConf: 0.99 },
    ],
  },
  {
    id: "E4",
    messageId: "<CAF2d81Lr0x1203@mail.lionrock-mc.example>",
    partner: "lionrock",
    fromName: "Lion Rock 獅山找換",
    from: "docs@lionrock-mc.example",
    subject: "Docs 3/12",
    date: "2026/12/03 17:58",
    body:
      "Hi,\n\nPurchase note and invoice attached (photos).\nKRW was recounted and corrected by hand. PHP was missing from the print, so we added it by hand.\n\nThanks,\nLion Rock",
    attachments: [
      { id: "A5", fileName: "IMG_1187.jpg", fileType: "jpg", sizeKb: 2410, docId: "t3-p", hash: "e3a90c4d17b6f285", quality: "photo", classifyConf: 0.93 },
      { id: "A6", fileName: "IMG_1188.jpg", fileType: "jpg", sizeKb: 2286, docId: "t3-i", hash: "2f6c8b01d95ea347", quality: "photo", classifyConf: 0.95 },
    ],
  },
  {
    id: "E5",
    messageId: "<CAF2d9aLr0x1207@mail.lionrock-mc.example>",
    partner: "lionrock",
    fromName: "Lion Rock 獅山找換",
    from: "docs@lionrock-mc.example",
    subject: "Purchase note / Invoice 7 Dec",
    date: "2026/12/07 18:30",
    body: "Hi,\n\nPlease see attached purchase note and invoice for 7 Dec.\n\nThanks,\nLion Rock",
    attachments: [
      { id: "A7", fileName: "LR-PN-1207.pdf", fileType: "pdf", sizeKb: 356, docId: "t4-p", hash: "b8d24f6a0e13c579", quality: "pdf", classifyConf: 0.97 },
      { id: "A8", fileName: "LR-INV-241.pdf", fileType: "pdf", sizeKb: 298, docId: "t4-i", hash: "5a1e7c93f0b2d846", quality: "pdf", classifyConf: 0.98 },
    ],
  },
  {
    id: "E6",
    messageId: "<CAF2dA7Lr0xFwd1207@mail.lionrock-mc.example>",
    partner: "lionrock",
    fromName: "Lion Rock 獅山找換",
    from: "docs@lionrock-mc.example",
    subject: "Fwd: Purchase note / Invoice 7 Dec",
    date: "2026/12/07 21:12",
    body:
      "Forwarding again in case the previous mail did not arrive.\n\n---------- Forwarded message ---------\nSubject: Purchase note / Invoice 7 Dec",
    attachments: [
      { id: "A9", fileName: "LR-PN-1207.pdf", fileType: "pdf", sizeKb: 356, docId: "t4-p", hash: "b8d24f6a0e13c579", quality: "pdf", classifyConf: 0.97 },
      { id: "A10", fileName: "LR-INV-241.pdf", fileType: "pdf", sizeKb: 298, docId: "t4-i", hash: "5a1e7c93f0b2d846", quality: "pdf", classifyConf: 0.98 },
    ],
  },
  {
    id: "E7",
    messageId: "<18d0c5f1e2a9@harbour-exchange.example>",
    partner: "harbour",
    fromName: "Harbour Exchange Accounts",
    from: "accounts@harbour-exchange.example",
    subject: "Statement & Invoice - 8 Dec 2026",
    date: "2026/12/08 09:15",
    body:
      "Dear Interbank team,\n\nOur scanner is under repair, so the statement is a phone photo this time. Invoice attached as PDF.\n\nBest regards,\nAccounts Department\nHarbour Exchange Ltd.",
    attachments: [
      { id: "A11", fileName: "IMG_2041.jpg", fileType: "jpg", sizeKb: 1874, docId: "t5-p", hash: "0c9f3a6e8d21b754", quality: "blurry", classifyConf: 0.61 },
      { id: "A12", fileName: "INV_HE-0447.pdf", fileType: "pdf", sizeKb: 140, docId: "t5-i", hash: "d64b0e2c7a95f183", quality: "pdf", classifyConf: 0.99 },
    ],
  },
  {
    id: "E8",
    messageId: "<18d0d93b7c40@harbour-exchange.example>",
    partner: "harbour",
    fromName: "Harbour Exchange Accounts",
    from: "accounts@harbour-exchange.example",
    subject: "Re: Statement & Invoice - 8 Dec 2026 (rescanned)",
    date: "",
    body:
      "Dear Interbank team,\n\nAs requested, please find the rescanned purchase statement attached.\nSorry for the inconvenience.\n\nBest regards,\nAccounts Department\nHarbour Exchange Ltd.",
    resend: true,
    attachments: [
      { id: "A13", fileName: "PS_20261208.pdf", fileType: "pdf", sizeKb: 187, docId: "t5-p", hash: "8e47b1c03f6a2d95", quality: "pdf", classifyConf: 0.98 },
    ],
  },
];

export function getEmail(id: string): Email | undefined {
  return EMAILS.find((e) => e.id === id);
}

export function findAttachment(id: string) {
  for (const e of EMAILS) {
    const a = e.attachments.find((x) => x.id === id);
    if (a) return { email: e, attachment: a };
  }
  return undefined;
}

/** 添付ファイル ID → 書類 ID */
export const ATTACHMENT_DOCS: Record<string, string> = Object.fromEntries(
  EMAILS.flatMap((e) => e.attachments.map((a) => [a.id, a.docId])),
);
