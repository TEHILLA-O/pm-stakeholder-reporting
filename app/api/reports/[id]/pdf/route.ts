import { idSchema } from "@/lib/api-schemas";
import { guardRequest } from "@/lib/guard";
import { fail, parseBody } from "@/lib/http";
import { renderReportPdf } from "@/lib/pdf";
import { getProject, getReport } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    guardRequest(request, "read");
    const { id } = await context.params;
    const reportId = parseBody(idSchema, id);
    const report = await getReport(reportId);
    const project = report ? await getProject(report.projectId) : undefined;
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
