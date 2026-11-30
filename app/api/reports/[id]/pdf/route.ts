import { fail } from "@/lib/http";
import { renderReportPdf } from "@/lib/pdf";
import { getProject, getReport } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const report = getReport(id);
    const project = report ? getProject(report.projectId) : undefined;
    if (!report || !project) return fail(new Error("That report is not in the history."));
    const bytes = await renderReportPdf(project, report);
    const filename = `${project.name.replace(/[^A-Za-z0-9]+/g, "")}_${report.audience}.pdf`;
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return fail(error);
  }
}
