import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = { title: "設定・辞書" };

export default function Page() {
  return <SettingsView />;
}
