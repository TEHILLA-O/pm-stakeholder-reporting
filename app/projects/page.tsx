import type { Metadata } from "next";
import { Suspense } from "react";

import { ProjectsView } from "@/components/views/projects";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading projects.</p>}>
      <ProjectsView />
    </Suspense>
  );
}
