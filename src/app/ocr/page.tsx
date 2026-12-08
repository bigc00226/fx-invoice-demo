import type { Metadata } from "next";
import { OcrView } from "@/components/ocr/OcrView";

export const metadata: Metadata = { title: "OCR方式とコスト" };

export default function Page() {
  return <OcrView />;
}
