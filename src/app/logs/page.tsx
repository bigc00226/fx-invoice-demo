import type { Metadata } from "next";
import { LogsView } from "@/components/logs/LogsView";

export const metadata: Metadata = { title: "ログ・通知" };

export default function Page() {
  return <LogsView />;
}
