import type { Metadata } from "next";

import { AutomationView } from "@/components/views/automation";

export const metadata: Metadata = { title: "Automation" };

export default function Page() {
  return <AutomationView />;
}
