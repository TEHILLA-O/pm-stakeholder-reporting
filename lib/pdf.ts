import { documentLines } from "@/lib/draft-copy";
import type { Project, ReportRecord } from "@/lib/types";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function renderReportPdf(project: Project, report: ReportRecord, now = new Date()): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 56;
  const ink = rgb(0.07, 0.13, 0.2);
  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const nextPage = () => {
    page = doc.addPage([pageWidth, pageHeight]);
    y = pageHeight - margin;
  };

  const drawLine = (text: string, size: number, face: typeof regular, gap: number) => {
    if (y - gap < margin) nextPage();
    page.drawText(text, { x: margin, y: y - size, size, font: face, color: ink });
    y -= gap;
  };

  page.drawRectangle({ x: 0, y: pageHeight - 28, width: pageWidth, height: 28, color: rgb(0.06, 0.1, 0.16) });
  page.drawText("Harbour and Pine", {
    x: margin,
    y: pageHeight - 18,
    size: 10,
    font: bold,
    color: rgb(0.9, 0.96, 0.94),
  });

  documentLines(project, report.content, now).forEach((line, index) => {
    if (!line) {
      y -= 8;
      return;
    }
    const size = index === 0 ? 18 : index === 1 ? 13 : 11;
    const face = index < 2 ? bold : regular;
    drawLine(line, size, face, index < 3 ? size + 8 : 15);
  });

  doc.setTitle(`${report.projectName} ${report.audience} brief`);
  doc.setAuthor("Harbour and Pine");
  return doc.save();
}
