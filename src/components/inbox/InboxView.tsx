"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  CircleX,
  FileImage,
  FileText,
  Inbox,
  Paperclip,
  Search,
  Tag,
  TriangleExclamationPoint,
} from "lucide-react";
import { DOCS, PARTNERS } from "@/lib/data";
import { fmtJst } from "@/lib/format";
import { availableEmails, docKindJa, GMAIL_QUERY } from "@/lib/run";
import { useDemoState } from "@/lib/store";
import type { Email } from "@/lib/types";
import { DocumentImage } from "@/components/docs/Documents";
import { DocumentViewer } from "@/components/docs/DocumentViewer";
import { ButtonLink, Card, Note, PageHeader, Pill, cx } from "@/components/ui";

type LabelKey = "all" | "harbour" | "lionrock" | "done" | "attention";

export function InboxView() {
  const state = useDemoState();
  const [label, setLabel] = useState<LabelKey>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);

  const emails = useMemo(() => {
    return availableEmails(state)
      .map((e) => ({ ...e, date: e.resend && state.resendAt ? fmtJst(state.resendAt) : e.date }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state]);

  const processed = (e: Email) => state.processedMessageIds.includes(e.messageId);
  const failed = (e: Email) => e.attachments.some((a) => state.attachmentResults[a.id]?.outcome === "fail");
  const dupe = (e: Email) => e.attachments.length > 0 && e.attachments.every((a) => state.attachmentResults[a.id]?.outcome === "duplicate");

  const filtered = emails.filter((e) => {
    if (label === "harbour" || label === "lionrock") return e.partner === label;
    if (label === "done") return processed(e);
    if (label === "attention") return failed(e);
    return true;
  });
  const selected = filtered.find((e) => e.id === selectedId) ?? filtered[0];
  const unprocessed = emails.filter((e) => !processed(e)).length;

  const labels: { key: LabelKey; name: string; count: number; color?: string; indent?: boolean }[] = [
    { key: "all", name: "受信トレイ", count: emails.length },
    { key: "harbour", name: PARTNERS.harbour.short, count: emails.filter((e) => e.partner === "harbour").length, color: "#3f6aa9", indent: true },
    { key: "lionrock", name: PARTNERS.lionrock.short, count: emails.filter((e) => e.partner === "lionrock").length, color: "#b91c1c", indent: true },
    { key: "done", name: "照合/取込済み", count: emails.filter(processed).length, color: "#059669" },
    { key: "attention", name: "照合/要確認", count: emails.filter(failed).length, color: "#d97706" },
  ];

  return (
    <>
      <PageHeader
        step="STEP 1　メール・スプシからデータを取り出す"
        title="Gmail に届いた書類"
        description={
          <>
            取引先ごとのラベル（または差出人）が付いたメールを、システムが定期的に確認します。添付の PDF・JPG・PNG を取り出して Google ドライブに保存し、OCR で読み取ります。
            <span className="text-slate-500">（画面は Gmail を簡略化したイメージです）</span>
          </>
        }
        actions={
          <ButtonLink href="/import" variant="primary" size="lg">
            {unprocessed ? `未処理 ${unprocessed} 件を取り込む` : "取込画面を開く"}
            <ArrowRight className="size-4" />
          </ButtonLink>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
            <Search className="size-4 shrink-0 text-slate-400" />
            <span className="truncate font-mono text-xs text-slate-600">{GMAIL_QUERY}</span>
          </div>
          <span className="hidden shrink-0 text-xs text-slate-500 md:inline">システムが {state.settings.interval}に実行する検索条件</span>
        </div>

        <div className="grid min-h-[620px] grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[190px_minmax(300px,380px)_minmax(0,1fr)]">
          {/* ラベル */}
          <div className="border-b border-slate-200 p-2.5 md:border-b-0 md:border-r">
            <div className="flex gap-1 overflow-x-auto md:block md:space-y-0.5">
              {labels.map((l) => (
                <button
                  key={l.key}
                  type="button"
                  onClick={() => {
                    setLabel(l.key);
                    setSelectedId(null);
                  }}
                  className={cx(
                    "flex w-full shrink-0 items-center gap-2 rounded-r-full rounded-l-md py-1.5 pr-3 text-left text-[13px] whitespace-nowrap md:shrink",
                    l.indent ? "pl-6" : "pl-2.5",
                    label === l.key ? "bg-brand-100 font-semibold text-brand-900" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {l.key === "all" ? <Inbox className="size-4" /> : <Tag className="size-3.5" style={{ color: l.color }} fill={l.color} fillOpacity={0.15} />}
                  <span className="flex-1 truncate">{l.indent ? l.name : l.name}</span>
                  <span className="text-xs text-slate-500">{l.count}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 hidden px-2.5 text-[11px] leading-relaxed text-slate-400 md:block">
              「輸出入」ラベルの下に取引先ごとのラベルを作り、取込が終わると「照合/取込済み」を自動で付けます。
            </div>
          </div>

          {/* 一覧 */}
          <div className="border-b border-slate-200 xl:border-b-0 xl:border-r">
            {filtered.length === 0 && <div className="p-8 text-center text-sm text-slate-400">このラベルのメールはありません</div>}
            <ul>
              {filtered.map((e) => {
                const active = selected?.id === e.id;
                const isNew = !processed(e);
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(e.id)}
                      className={cx(
                        "block w-full border-b border-slate-100 px-4 py-3 text-left transition-colors",
                        active ? "bg-brand-50" : "hover:bg-slate-50",
                        isNew && !active && "bg-white",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {isNew && <span className="size-2 shrink-0 rounded-full bg-brand-600" />}
                        <span className={cx("min-w-0 flex-1 truncate text-[13px]", isNew ? "font-bold text-ink" : "font-medium text-slate-700")}>{e.fromName}</span>
                        <span className="shrink-0 text-[11px] text-slate-500 tnum">{e.date.slice(5)}</span>
                      </div>
                      <div className={cx("mt-0.5 truncate text-[13px]", isNew ? "font-semibold text-ink" : "text-slate-700")}>{e.subject}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Pill tone={e.partner === "harbour" ? "brand" : "rose"}>{PARTNERS[e.partner].label}</Pill>
                        <span className="flex items-center gap-0.5 text-[11px] text-slate-500">
                          <Paperclip className="size-3" />
                          {e.attachments.length}
                        </span>
                        {processed(e) && !failed(e) && !dupe(e) && <Pill tone="emerald">取込済み</Pill>}
                        {dupe(e) && <Pill tone="slate">重複のためスキップ</Pill>}
                        {failed(e) && <Pill tone="amber">要確認</Pill>}
                        {e.resend && <Pill tone="teal">再送</Pill>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 本文 */}
          <div className="min-w-0 md:col-span-2 xl:col-span-1">
            {selected ? (
              <MessageView email={selected} onOpen={setViewer} />
            ) : (
              <div className="p-10 text-center text-sm text-slate-400">メールを選んでください</div>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-4">
        <Note>
          取引先2社は書式が違います（{PARTNERS.harbour.short}：{PARTNERS.harbour.formatNote}／{PARTNERS.lionrock.short}：{PARTNERS.lionrock.formatNote}）。
          写真で届く書類、手書きの訂正、同じメールの転送（二重取込）、読めない写真も含めています。
        </Note>
      </div>

      {viewer && <DocumentViewer attachmentId={viewer} onClose={() => setViewer(null)} />}
    </>
  );
}

function MessageView({ email, onOpen }: { email: Email; onOpen: (attId: string) => void }) {
  const state = useDemoState();
  const p = PARTNERS[email.partner];
  const isProcessed = state.processedMessageIds.includes(email.messageId);
  return (
    <div className="p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold leading-snug text-ink">{email.subject}</h2>
        <Pill tone={email.partner === "harbour" ? "brand" : "rose"}>{p.label}</Pill>
        {isProcessed && <Pill tone="emerald">照合/取込済み</Pill>}
      </div>
      <div className="mt-3 flex items-start gap-3">
        <div className={cx("flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white", email.partner === "harbour" ? "bg-brand-600" : "bg-red-700")}>
          {email.partner === "harbour" ? "H" : "獅"}
        </div>
        <div className="min-w-0 flex-1 text-[13px]">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-ink">{email.fromName}</span>
            <span className="truncate text-xs text-slate-500">&lt;{email.from}&gt;</span>
          </div>
          <div className="text-xs text-slate-500">宛先：輸出入書類 &lt;fx-docs@example.jp&gt;</div>
        </div>
        <div className="shrink-0 text-xs text-slate-500 tnum">{email.date}</div>
      </div>
      <pre className="mt-5 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-slate-800">{email.body}</pre>
      <div className="mt-2 font-mono text-[10.5px] text-slate-400">Message-ID: {email.messageId}</div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Paperclip className="size-3.5" />
          添付ファイル {email.attachments.length} 件
          <span className="font-normal text-slate-400">（クリックで原本を表示）</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {email.attachments.map((a) => {
            const res = state.attachmentResults[a.id];
            const doc = DOCS[a.docId];
            const Icon = a.fileType === "pdf" ? FileText : FileImage;
            return (
              <div key={a.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <button type="button" onClick={() => onOpen(a.id)} className="group block w-full text-left">
                  <div className="relative h-36 overflow-hidden bg-slate-100">
                    <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 transition-transform group-hover:scale-[1.03]">
                      <DocumentImage docId={a.docId} quality={a.quality} zoom={0.36} />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2">
                    <Icon className={cx("size-4 shrink-0", a.fileType === "pdf" ? "text-rose-600" : "text-sky-600")} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{a.fileName}</span>
                    <span className="shrink-0 text-[11px] text-slate-400">{a.sizeKb >= 1000 ? `${(a.sizeKb / 1000).toFixed(1)}MB` : `${a.sizeKb}KB`}</span>
                  </div>
                </button>
                <div className="border-t border-slate-100 px-3 py-2 text-[11.5px]">
                  {!res && <span className="text-slate-400">未処理（次回の自動取込で読み取ります）</span>}
                  {res?.outcome === "import" && (
                    <span className="flex items-center gap-1.5 text-emerald-700">
                      <CircleCheck className="size-3.5 shrink-0" />
                      <span className="min-w-0">
                        {docKindJa(doc)}として取込 →{" "}
                        <Link href={`/sheet#${doc.txId}`} className="font-semibold underline decoration-emerald-300 underline-offset-2 hover:decoration-emerald-600">
                          確認用シート
                        </Link>
                      </span>
                    </span>
                  )}
                  {res?.outcome === "duplicate" && (
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <TriangleExclamationPoint className="size-3.5 shrink-0 text-slate-400" />
                      同じファイルを取込済みのためスキップ（二重取込の防止）
                    </span>
                  )}
                  {res?.outcome === "fail" && (
                    <span className="flex items-center gap-1.5 text-rose-700">
                      <CircleX className="size-3.5 shrink-0" />
                      読取失敗 → 担当者に通知済み
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
