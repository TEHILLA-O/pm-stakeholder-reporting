"use client";

import Link from "next/link";
import { useMemo } from "react";

import { ReportDocument } from "@/components/report-document";
import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";

export function PrintView({ id }: { id: string }) {
  const { data, ready } = useWorkspace();
  const report = data.reports.find((item) => item.id === id);
  const project = data.projects.find((item) => item.id === report?.projectId);
  const now = useMemo(() => new Date(data.generatedAt), [data.generatedAt]);

  if (!ready) return <p className="p-8">Loading the brief.</p>;
  if (!report || !project) {
    return (
      <div className="p-8">
        <h1 className="font-serif text-4xl">Brief not found</h1>
        <Link href="/reports" className="mt-4 inline-block text-sm text-teal-deep">
          Back to history
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper px-4 py-8 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[820px] flex-wrap items-center justify-between gap-3">
        <Link href={`/reports/${id}`} className="text-sm text-teal-deep">
          Back to review
        </Link>
        <div className="flex gap-2">
          <Button type="button" onClick={() => window.print()}>
            Print or save as PDF
          </Button>
          <Button asChild variant="quiet">
            <a href={`/api/reports/${id}/pdf`}>Download the PDF</a>
          </Button>
        </div>
      </div>
      <div className="sheet mx-auto max-w-[820px]">
        <ReportDocument project={project} content={report.content} now={now} />
        <p className="mt-8 text-xs text-muted">Prepared for review. Not sent.</p>
      </div>
    </div>
  );
}
