import { projectsFromTable } from "@/lib/csv";
import { outbound } from "@/lib/outbound";
import type { Project } from "@/lib/types";

export function sheetsConfigured(): boolean {
  return Boolean(process.env.GOOGLE_SHEETS_SPREADSHEET_ID && process.env.GOOGLE_SHEETS_API_KEY);
}

export function sheetsDetail(): string {
  if (!sheetsConfigured()) {
    return "Sheets is not connected. The sample portfolio is in use. Set a spreadsheet id and an API key to read a public sheet.";
  }
  return "A spreadsheet id and an API key are set. Refresh pulls rows into the portfolio.";
}

let cache: { at: number; projects: Project[] } | null = null;

export async function fetchSheetProjects(now = new Date()): Promise<Project[]> {
  if (!sheetsConfigured()) return [];
  if (cache && Date.now() - cache.at < 60_000) return cache.projects;
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID ?? "";
  const range = process.env.GOOGLE_SHEETS_RANGE || "Sheet1!A1:Z1000";
  const key = process.env.GOOGLE_SHEETS_API_KEY ?? "";
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?key=${encodeURIComponent(key)}`;
  const response = await outbound(url, {}, { timeoutMs: 15_000, attempts: 2 });
  if (!response.ok) throw new Error(`Google Sheets returned ${response.status}.`);
  const data = (await response.json()) as { values?: string[][] };
  const values = data.values ?? [];
  const { projects } = projectsFromTable(values, "sheets", now);
  cache = { at: Date.now(), projects };
  return projects;
}

export function clearSheetCache(): void {
  cache = null;
}
