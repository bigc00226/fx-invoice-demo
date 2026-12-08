import type { Metadata } from "next";
import { ImportView } from "@/components/import/ImportView";

export const metadata: Metadata = { title: "取込・OCR" };

export default function Page() {
  return <ImportView />;
}
