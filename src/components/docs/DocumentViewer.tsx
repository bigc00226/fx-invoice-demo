"use client";

import { useEffect, useState } from "react";
import { FileImage, FileText, ScanText, X } from "lucide-react";
import { DOCS, PARTNERS, findAttachment } from "@/lib/data";
import { docKindJa } from "@/lib/run";
import { cx } from "@/components/ui";
import { DocumentImage } from "./Documents";
import { Portal } from "@/components/Portal";

export function DocumentViewer({ attachmentId, highlight, onClose }: { attachmentId: string; highlight?: string[]; onClose: () => void }) {
  const [overlay, setOverlay] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const found = findAttachment(attachmentId);
  if (!found) return null;
  const { attachment: att, email } = found;
  const doc = DOCS[att.docId];
  const p = PARTNERS[doc.partner];
  const blurry = att.quality === "blurry";
  const Icon = att.fileType === "pdf" ? FileText : FileImage;

  return (
    <Portal>
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-[860px] animate-fade-up flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <div className={cx("flex size-9 shrink-0 items-center justify-center rounded-lg", att.fileType === "pdf" ? "bg-rose-50 text-rose-600" : "bg-sky-50 text-sky-600")}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-ink">{att.fileName}</div>
            <div className="truncate text-xs text-slate-500">
              {p.short}・{email.date || "再送メール"} 受信・{att.sizeKb >= 1000 ? `${(att.sizeKb / 1000).toFixed(1)} MB` : `${att.sizeKb} KB`}
            </div>
          </div>
          <div className="hidden text-right text-xs sm:block">
            <div className="text-slate-500">書類の判別</div>
            <div className="font-semibold text-ink">
              {docKindJa(doc)}
              <span className="ml-1 font-normal text-slate-500">{Math.round(att.classifyConf * 100)}%</span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="ml-1 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="閉じる">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2">
          <label className={cx("flex items-center gap-2 text-xs font-medium", blurry ? "text-slate-400" : "cursor-pointer text-slate-700")}>
            <input type="checkbox" className="size-4 accent-brand-600" checked={overlay && !blurry} disabled={blurry} onChange={(e) => setOverlay(e.target.checked)} />
            <ScanText className="size-4" />
            OCR が読み取った行と信頼度を重ねて表示
          </label>
          {overlay && !blurry && (
            <div className="hidden items-center gap-3 text-[11px] text-slate-500 sm:flex">
              <span className="flex items-center gap-1">
                <i className="size-2.5 rounded-sm bg-green-600" />
                90%以上
              </span>
              <span className="flex items-center gap-1">
                <i className="size-2.5 rounded-sm bg-amber-600" />
                75〜89%
              </span>
              <span className="flex items-center gap-1">
                <i className="size-2.5 rounded-sm bg-red-600" />
                75%未満（手書きなど）
              </span>
            </div>
          )}
          {blurry && <span className="text-[11px] font-medium text-rose-600">この画像は読取信頼度が基準未満のため、読取失敗として扱います</span>}
        </div>
        <div className="flex-1 overflow-auto bg-slate-200/70 p-4 sm:p-6">
          <DocumentImage docId={doc.id} quality={att.quality} overlay={overlay} highlight={highlight} />
        </div>
      </div>
    </div>
    </Portal>
  );
}
