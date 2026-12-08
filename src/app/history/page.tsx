import type { Metadata } from "next";
import { HistoryView } from "@/components/history/HistoryView";

export const metadata: Metadata = { title: "履歴リスト" };

export default function Page() {
  return <HistoryView />;
}
