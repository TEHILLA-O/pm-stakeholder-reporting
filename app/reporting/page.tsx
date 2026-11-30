import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportingView } from "@/components/views/reporting";

export const metadata: Metadata = { title: "Stakeholder Reporting" };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading reporting.</p>}>
      <ReportingView />
    </Suspense>
  );
}
