import type { Metadata } from "next";

import { IntegrationsView } from "@/components/views/integrations";
import { protectAdminPage } from "@/lib/page-guard";

export const metadata: Metadata = { title: "Integrations" };

export default async function Page() {
  await protectAdminPage();
  return <IntegrationsView />;
}
