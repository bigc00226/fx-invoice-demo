"use client";

import { useState } from "react";
import { Bot, Coins, FileSearch, ShieldCheck, Sparkles, TestTubes } from "lucide-react";
import { fmt0 } from "@/lib/format";
import { Card, CardHeader, Note, PageHeader, Pill, cx } from "@/components/ui";

type Mark = "◎" | "○" | "△" | "×";

const METHODS = [
  { key: "drive", name: "Google ドライブの OCR", sub: "PDF・画像を文書に変換して文字を取り出す" },
  { key: "vision", name: "Cloud Vision API", sub: "画像から文字と位置を取り出す" },
  { key: "gemini", name: "生成AI（Gemini API）", sub: "画像を見て、決めた項目を表の形で返す", recommended: true },
] as const;

const ROWS: { label: string; cells: [Mark, string][] }[] = [
  {
    label: "印字された数字・文字",
    cells: [
      ["○", "きれいな PDF なら読める"],
      ["◎", "文字の読み取りは高精度"],
      ["◎", "高精度"],
    ],
  },
  {
    label: "表の形（どの数字がどの通貨の行か）",
    cells: [
      ["△", "列がずれやすい"],
      ["○", "文字の位置から行を組み立てる処理を作り込む必要あり"],
      ["◎", "行ごとに「通貨・外貨額・レート・HKD額」で返せる"],
    ],
  },
  {
    label: "手書きの訂正・追記",
    cells: [
      ["×", "ほぼ読めない"],
      ["○", "文字は読めるが、訂正か追記かは判断できない"],
      ["○", "取消線と書き直しを区別して返せる（人の確認は必須）"],
    ],
  },
  {
    label: "書類の種類の判別",
    cells: [
      ["×", "別にルールを作る"],
      ["△", "キーワードで判別するルールを作る"],
      ["◎", "読み取りと同時に判別"],
    ],
  },
  {
    label: "スマホ写真（斜め・影・押印の重なり）",
    cells: [
      ["△", "崩れやすい"],
      ["○", "比較的強い"],
      ["○", "比較的強い"],
    ],
  },
  {
    label: "取引先の書式が増えたとき",
    cells: [
      ["△", "書式ごとに作り込み"],
      ["△", "書式ごとに作り込み"],
      ["◎", "読み取りの指示を少し足すだけ"],
    ],
  },
  {
    label: "準備（Google Workspace 内で完結）",
    cells: [
      ["◎", "追加設定なし"],
      ["○", "Google Cloud の設定と課金登録が必要"],
      ["○", "API キーの発行と課金登録が必要"],
    ],
  },
];

const markColor: Record<Mark, string> = {
  "◎": "text-emerald-600",
  "○": "text-brand-600",
  "△": "text-amber-600",
  "×": "text-rose-600",
};

/* 概算の前提（2025年時点の公開価格をもとにした試算。契約時に最新価格で計算し直します） */
const USD_JPY = 155;
const GEMINI_PER_PAGE_USD_LOW = (3000 * 0.3 + 1000 * 2.5) / 1_000_000; // 入力 3,000 / 出力 1,000 トークン
const GEMINI_PER_PAGE_USD_HIGH = GEMINI_PER_PAGE_USD_LOW * 2; // 再読取・検算の再質問を見込んだ上限
const VISION_FREE = 1000;
const VISION_PER_1000_USD = 1.5;

export function OcrView() {
  const [pages, setPages] = useState(200);
  const gLow = Math.round(pages * GEMINI_PER_PAGE_USD_LOW * USD_JPY);
  const gHigh = Math.round(pages * GEMINI_PER_PAGE_USD_HIGH * USD_JPY);
  const vision = Math.round((Math.max(0, pages - VISION_FREE) / 1000) * VISION_PER_1000_USD * USD_JPY);

  return (
    <>
      <PageHeader
        title="OCR 方式の比較と月額コスト"
        description="ご依頼にあった 3 つの方式を、本件の書類（表形式・同じ通貨が 2 行・手書きの追記・スマホ写真）で比べました。おすすめは、表の読み取りと書類の判別を一度にできる生成AI（Gemini API）に、読み間違いを見つける三重の検算を組み合わせる方式です。"
      />

      <Card className="mb-5 overflow-hidden">
        <div className="grid grid-cols-1 gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="bg-gradient-to-br from-brand-800 to-brand-950 p-6 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-200">
              <Sparkles className="size-4" />
              おすすめの構成
            </div>
            <div className="mt-2 text-xl font-bold leading-snug">生成AI（Gemini API）で読み取り、<br />三重の検算で「誤読を OK にしない」</div>
            <p className="mt-3 text-[13px] leading-relaxed text-brand-100/90">
              AI の読み取りをそのまま信じず、計算で裏付けを取ります。合わない箇所は色を付けて人に知らせるので、読み間違いが「たまたま一致して OK」になることを防げます。
            </p>
          </div>
          <div className="grid grid-cols-1 gap-px bg-slate-100 sm:grid-cols-3">
            {[
              { t: "① 行ごとの検算", d: "外貨額 × レート ＝ HKD額 を全行で確認" },
              { t: "② 合計の検算", d: "明細の合計 ＝ 書類に書かれた合計 を確認" },
              { t: "③ 数量の照合", d: "香港側の外貨額 ＝ 弊社INVOICE の数量（スプシから直接読込）" },
            ].map((x) => (
              <div key={x.t} className="bg-white p-5">
                <div className="text-sm font-semibold text-ink">{x.t}</div>
                <div className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600">{x.d}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="mb-5 overflow-hidden">
        <CardHeader icon={<FileSearch className="size-5" />} title="精度の比較（本件の書類で求められる力）" sub="◎ 得意　○ 対応できる　△ 作り込みが必要　× 不向き" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-[13px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-[220px] px-5 py-3 text-left text-xs font-semibold text-slate-500">比べる点</th>
                {METHODS.map((m) => (
                  <th key={m.key} className={cx("px-4 py-3 text-left align-bottom", "recommended" in m && "bg-brand-50/70")}>
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-semibold text-ink">{m.name}</span>
                      {"recommended" in m && <Pill tone="emerald">おすすめ</Pill>}
                    </div>
                    <div className="mt-0.5 text-[11.5px] font-normal text-slate-500">{m.sub}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label} className="border-b border-slate-100">
                  <td className="px-5 py-3 text-[12.5px] font-semibold text-slate-700">{r.label}</td>
                  {r.cells.map(([mark, text], i) => (
                    <td key={i} className={cx("px-4 py-3 align-top", i === 2 && "bg-brand-50/40")}>
                      <div className="flex items-start gap-2">
                        <span className={cx("text-base font-bold leading-5", markColor[mark])}>{mark}</span>
                        <span className="text-[12.5px] leading-relaxed text-slate-600">{text}</span>
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-slate-50/60">
                <td className="px-5 py-3.5 text-[12.5px] font-semibold text-slate-700">月額の目安（月 {fmt0(pages)} 枚）</td>
                <td className="px-4 py-3.5 text-[15px] font-bold text-ink tnum">0 円</td>
                <td className="px-4 py-3.5">
                  <div className="text-[15px] font-bold text-ink tnum">{fmt0(vision)} 円</div>
                  <div className="text-[11px] text-slate-500">月 1,000 枚まで無料枠</div>
                </td>
                <td className="bg-brand-50/60 px-4 py-3.5">
                  <div className="text-[15px] font-bold text-brand-800 tnum">
                    約 {fmt0(gLow)}〜{fmt0(gHigh)} 円
                  </div>
                  <div className="text-[11px] text-slate-500">1 枚あたり 約 {(GEMINI_PER_PAGE_USD_LOW * USD_JPY).toFixed(1)}〜{(GEMINI_PER_PAGE_USD_HIGH * USD_JPY).toFixed(1)} 円</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<Coins className="size-5" />} title="月の枚数で試算する" sub="スライダーを動かすと、上の表の月額も変わります。" />
          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-700">読み取る書類の枚数</span>
              <span className="text-2xl font-bold text-ink tnum">
                {fmt0(pages)} <span className="text-sm font-semibold text-slate-500">枚／月</span>
              </span>
            </div>
            <input type="range" min={20} max={3000} step={10} value={pages} onChange={(e) => setPages(Number(e.target.value))} className="mt-3 w-full accent-brand-600" />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400 tnum">
              <span>20</span>
              <span>1,000</span>
              <span>2,000</span>
              <span>3,000</span>
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { name: "Google ドライブの OCR", v: "0 円", w: 0 },
                { name: "Cloud Vision API", v: `${fmt0(vision)} 円`, w: vision },
                { name: "生成AI（Gemini API）", v: `約 ${fmt0(gLow)}〜${fmt0(gHigh)} 円`, w: gHigh, strong: true },
              ].map((x) => (
                <div key={x.name}>
                  <div className="flex justify-between text-[12.5px]">
                    <span className={cx(x.strong ? "font-semibold text-brand-800" : "text-slate-600")}>{x.name}</span>
                    <span className="font-semibold text-ink tnum">{x.v}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={cx("h-full rounded-full", x.strong ? "bg-brand-600" : "bg-slate-400")} style={{ width: `${Math.min(100, (x.w / Math.max(gHigh, vision, 1)) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11.5px] leading-relaxed text-slate-500">
              試算の前提：2025 年時点の公開価格（Gemini Flash 系：入力 100 万トークンあたり 0.30 ドル・出力 2.50 ドル／Cloud Vision：1,000 枚あたり 1.50 ドル）、1 ドル ＝ {USD_JPY} 円、1 枚あたり入力 約 3,000・出力 約 1,000 トークン。上限は再読取を見込んで 2 倍にしています。契約時に最新の価格で計算し直します。
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader icon={<TestTubes className="size-5" />} title="納品時のテスト（サンプル書類で実測）" sub="実際の書類をお預かりして、3 方式の読み取り結果を項目ごとに比べた表をお渡しします。" />
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-[11.5px] font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-2">テストする書類・場面</th>
                  <th className="px-3 py-2">システムの期待する動き</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["印字の PDF（2 社の書式）", "全項目を読み取り、自動で OK 判定"],
                  ["スマホで撮った写真", "読み取り、信頼度が低い項目は要確認"],
                  ["同じ通貨が 2 行ある明細", "合算して弊社INVOICE の数量と照合"],
                  ["手書きの訂正・追記", "検出して要確認。人が確定するまで OK にしない"],
                  ["押印が数字に重なる", "行・合計の検算で読み間違いを検出"],
                  ["通貨の表記ゆれ（NTB など）", "辞書で通貨コードに補正"],
                  ["ぼやけた写真", "読取失敗として通知し、数値は書き込まない"],
                  ["同じ書類の転送・再送", "指紋（ハッシュ）で見分けて二重に取り込まない"],
                ].map(([a, b]) => (
                  <tr key={a} className="border-b border-slate-100 last:border-0">
                    <td className="px-5 py-2.5 font-medium text-ink">{a}</td>
                    <td className="px-3 py-2.5 text-slate-600">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Note icon={<ShieldCheck className="size-4" />}>
          <b>書類の扱いについて：</b>Gemini API の無料枠は、送った内容が Google のサービス改善に使われる場合があります。金融の書類を扱うため、課金を有効にした有料枠での利用をおすすめします（月額は上の試算のとおり少額です）。
        </Note>
        <Note tone="slate" icon={<Bot className="size-4" />}>
          <b>Google Workspace 内で完結：</b>Gmail・ドライブ・スプレッドシートの操作はすべて Google Apps Script で行います。外部に出るのは、読み取りのために Gemini API へ送る添付書類の画像だけです。API キーはスクリプトのプロパティに保存し、シートには表示しません。
        </Note>
      </div>
    </>
  );
}
