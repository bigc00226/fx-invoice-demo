import type { Metadata } from "next";
import { InboxView } from "@/components/inbox/InboxView";

export const metadata: Metadata = { title: "受信メール" };

export default function Page() {
  return <InboxView />;
}
