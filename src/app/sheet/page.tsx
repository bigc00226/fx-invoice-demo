import type { Metadata } from "next";
import { SheetView } from "@/components/sheet/SheetView";

export const metadata: Metadata = { title: "確認用シート" };

export default function Page() {
  return <SheetView />;
}
