"use client";

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_DICTIONARY, currencyJa } from "./currency";
import { DOCS, getTx } from "./data";
import { fmt0, fmt2 } from "./format";
import { evaluateAll, issueSummary, type Evaluation } from "./reconcile";
import { applyRun, planImport } from "./run";
import type { DemoState, Resolution, Settings } from "./types";

const STORAGE_KEY = "fx-invoice-demo:v1";
const VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  okMax: 50,
  reviewMax: 500,
  rowTolerance: 1,
  lowConf: 0.8,
  failConf: 0.6,
  jpyPerHkd: 19.85,
  interval: "15分ごと",
  notifyTo: "keiri@example.jp",
  notifyOn: { fail: true, NG: true, REVIEW: true },
  staffName: "経理 佐藤",
  ocrEngine: "gemini",
  dictionary: DEFAULT_DICTIONARY,
};

export const INITIAL_STATE: DemoState = {
  version: VERSION,
  processedMessageIds: [],
  importedHashes: {},
  attachmentResults: {},
  resendAt: null,
  runs: [],
  importLog: [],
  judgeLog: [],
  notifications: [],
  corrections: [],
  resolutions: {},
  confirmed: {},
  txMeta: {},
  settings: DEFAULT_SETTINGS,
};

export type Action =
  | { type: "RUN_IMPORT"; at: string }
  | { type: "RECEIVE_RESEND"; at: string }
  | { type: "RESOLVE"; txId: string; choices: Record<string, Resolution>; at: string }
  | { type: "CONFIRM"; txId: string; comment: string; at: string }
  | { type: "REJUDGE"; txId: string; at: string }
  | { type: "SETTINGS"; patch: Partial<Settings> }
  | { type: "DICT_ADD"; raw: string; code: string }
  | { type: "DICT_REMOVE"; raw: string }
  | { type: "RESET_SETTINGS" }
  | { type: "RESET" };

function rejudge(state: DemoState, txId: string, at: string, trigger: string): DemoState {
  const e = evaluateAll(state).find((x) => x.tx.id === txId);
  if (!e) return state;
  return {
    ...state,
    txMeta: { ...state.txMeta, [txId]: { registeredAt: state.txMeta[txId]?.registeredAt ?? at, updatedAt: at } },
    judgeLog: [
      ...state.judgeLog,
      {
        at,
        txId,
        status: e.display === "CONFIRMED" ? "REVIEW" : e.status,
        diff: e.diff,
        reason: (e.display === "CONFIRMED" ? "担当者が確認済み。" : "") + (issueSummary(e) || "すべての照合項目が一致"),
        trigger,
      },
    ],
  };
}

export function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "RUN_IMPORT":
      return applyRun(state, planImport(state), action.at);
    case "RECEIVE_RESEND":
      return state.resendAt ? state : { ...state, resendAt: action.at };
    case "RESOLVE": {
      const tx = getTx(action.txId);
      if (!tx) return state;
      const doc = DOCS[tx.purchaseDocId];
      const by = state.settings.staffName;
      const corrections = [...state.corrections];
      for (const [lineId, choice] of Object.entries(action.choices)) {
        const line = doc.lines.find((l) => l.id === lineId);
        if (!line?.hand) continue;
        const label = line.raw;
        if (line.hand.kind === "correction") {
          const printed = `${fmt0(line.hand.printedAmount ?? 0)}（印字）`;
          const hand = `${fmt0(line.amount)}（手書き）`;
          corrections.push({
            at: action.at,
            txId: action.txId,
            field: `${label} の外貨額`,
            before: `OCR候補：${printed} ／ ${hand}`,
            after: choice === "hand" ? hand : printed,
            by,
          });
        } else {
          corrections.push({
            at: action.at,
            txId: action.txId,
            field: `手書きで追加された行（${label} ${fmt0(line.amount)} ＝ ${fmt2(line.hkd)} HKD）`,
            before: "未確定",
            after: choice === "include" ? "照合に含める" : "照合から除外",
            by,
          });
        }
      }
      const next: DemoState = {
        ...state,
        resolutions: { ...state.resolutions, ...action.choices },
        corrections,
        confirmed: { ...state.confirmed, [action.txId]: { by, at: action.at, comment: "手書き部分を原本と照合して確定" } },
      };
      return rejudge(next, action.txId, action.at, "手書き部分の確定");
    }
    case "CONFIRM": {
      const next: DemoState = {
        ...state,
        confirmed: {
          ...state.confirmed,
          [action.txId]: { by: state.settings.staffName, at: action.at, comment: action.comment || undefined },
        },
      };
      return rejudge(next, action.txId, action.at, "担当者の確認");
    }
    case "REJUDGE":
      return rejudge(state, action.txId, action.at, "手動で再判定");
    case "SETTINGS":
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case "DICT_ADD": {
      const raw = action.raw.trim().toUpperCase();
      if (!raw) return state;
      const dictionary = [...state.settings.dictionary.filter((d) => d.raw.toUpperCase() !== raw), { raw, code: action.code }];
      return { ...state, settings: { ...state.settings, dictionary } };
    }
    case "DICT_REMOVE":
      return {
        ...state,
        settings: { ...state.settings, dictionary: state.settings.dictionary.filter((d) => d.raw !== action.raw) },
      };
    case "RESET_SETTINGS":
      return { ...state, settings: DEFAULT_SETTINGS };
    case "RESET":
      return INITIAL_STATE;
  }
}

/* ---------------- ブラウザ保存つきの小さなストア ---------------- */

let current: DemoState | null = null;
const listeners = new Set<() => void>();

function load(): DemoState {
  if (current) return current;
  current = INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed.version === VERSION) {
        current = { ...INITIAL_STATE, ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
      }
    }
  } catch {
    current = INITIAL_STATE;
  }
  return current;
}

function emit() {
  for (const l of listeners) l();
}

/** イベントハンドラーの中で最新の状態を読むとき用 */
export function getState(): DemoState {
  return load();
}

export function dispatch(action: Action) {
  current = reducer(load(), action);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* 保存できなくてもデモは動く */
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      current = null;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => INITIAL_STATE;

export function useDemoState(): DemoState {
  return useSyncExternalStore(subscribe, load, getServerSnapshot);
}

const noopSubscribe = () => () => {};
/** ブラウザでの表示に切り替わったら true（保存済みの状態を読み込んだ後） */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useEvaluations(): Evaluation[] {
  const state = useDemoState();
  return useMemo(() => evaluateAll(state), [state]);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export { currencyJa };
