import type { Metadata } from "next";

import { SettingsView } from "@/components/views/settings";
import { protectAdminPage } from "@/lib/page-guard";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  await protectAdminPage();
  return <SettingsView />;
}
