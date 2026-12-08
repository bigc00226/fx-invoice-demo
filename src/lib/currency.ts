import type { DictEntry } from "./types";

/** 弊社INVOICE（輸出入スプシ）の金種の列 */
export const DENOM_COLUMNS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000];

export interface CurrencyInfo {
  code: string;
  ja: string;
  denoms: number[];
}

/** 弊社INVOICE に並ぶ通貨（並び順もこの順） */
export const CURRENCIES: CurrencyInfo[] = [
  { code: "CNY", ja: "中国 人民元", denoms: [1, 5, 10, 20, 50, 100] },
  { code: "EUR", ja: "ユーロ", denoms: [5, 10, 20, 50, 100, 200, 500] },
  { code: "GBP", ja: "英ポンド", denoms: [5, 10, 20, 50] },
  { code: "USD", ja: "米ドル", denoms: [1, 2, 5, 10, 20, 50, 100] },
  { code: "KRW", ja: "韓国 ウォン", denoms: [1000, 5000, 10000, 50000] },
  { code: "TWD", ja: "台湾 ドル", denoms: [100, 200, 500, 1000, 2000] },
  { code: "SGD", ja: "シンガポール ドル", denoms: [2, 5, 10, 50, 100, 1000] },
  { code: "THB", ja: "タイ バーツ", denoms: [20, 50, 100, 500, 1000] },
  { code: "MYR", ja: "マレーシア リンギット", denoms: [1, 5, 10, 20, 50, 100] },
  { code: "AUD", ja: "豪ドル", denoms: [5, 10, 20, 50, 100] },
  { code: "PHP", ja: "フィリピン ペソ", denoms: [20, 50, 100, 200, 500, 1000] },
  { code: "CHF", ja: "スイス フラン", denoms: [10, 20, 50, 100, 200, 1000] },
];

export const KNOWN_CODES = new Set([
  ...CURRENCIES.map((c) => c.code),
  "HKD",
  "JPY",
  "VND",
  "IDR",
  "NZD",
  "CAD",
]);

export function currencyJa(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.ja ?? code;
}

/** 表記ゆれ辞書（設定シートの「辞書」タブに相当） */
export const DEFAULT_DICTIONARY: DictEntry[] = [
  { raw: "RMB", code: "CNY" },
  { raw: "CHINESE YUAN", code: "CNY" },
  { raw: "NTB", code: "TWD" },
  { raw: "NT$", code: "TWD" },
  { raw: "NT DOLLAR", code: "TWD" },
  { raw: "WON", code: "KRW" },
  { raw: "KOREAN WON", code: "KRW" },
  { raw: "S'PORE DOLLAR", code: "SGD" },
  { raw: "S$", code: "SGD" },
  { raw: "MALAYSIA RINGGIT", code: "MYR" },
  { raw: "RM", code: "MYR" },
  { raw: "THAI BAHT", code: "THB" },
  { raw: "BAHT", code: "THB" },
  { raw: "US DOLLAR", code: "USD" },
  { raw: "US$", code: "USD" },
  { raw: "EURO", code: "EUR" },
  { raw: "STERLING", code: "GBP" },
  { raw: "SWISS FRANC", code: "CHF" },
  { raw: "PESO", code: "PHP" },
  { raw: "A$", code: "AUD" },
];

/** 原文の通貨表記を通貨コードに直す。辞書にもコード一覧にもなければ null */
export function normalizeCurrency(raw: string, dictionary: DictEntry[]): string | null {
  const key = raw.trim().toUpperCase();
  if (KNOWN_CODES.has(key)) return key;
  const hit = dictionary.find((d) => d.raw.trim().toUpperCase() === key);
  return hit ? hit.code : null;
}
