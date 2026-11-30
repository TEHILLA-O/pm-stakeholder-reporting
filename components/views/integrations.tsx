"use client";

import { useState } from "react";

import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { formatStamp } from "@/lib/format";

export function IntegrationsView() {
  const { data, importCsv, refreshSheets } = useWorkspace();
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState<"csv" | "sheets" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { integrations } = data;

  async function onCsv(event: React.FormEvent) {
    event.preventDefault();
    setBusy("csv");
    setError(null);
    setMessage(null);
    try {
      const warnings = await importCsv(csv);
      setMessage(warnings.length > 0 ? warnings.join(" ") : "The CSV is now in the portfolio.");
      setCsv("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The file could not be read.");
    } finally {
      setBusy(null);
    }
  }

  async function onSheets() {
    setBusy("sheets");
    setError(null);
    setMessage(null);
    try {
      const count = await refreshSheets();
      setMessage(count === 1 ? "1 project was read from the sheet." : `${count} projects were read from the sheet.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sheets could not be read.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Integrations</h1>
        <p className="mt-2 max-w-2xl text-muted">Mock data is the default. Connect a sheet or upload a CSV when you want a live source. Gmail only receives drafts.</p>
      </header>
      {message ? <p className="text-sm text-good" role="status">{message}</p> : null}
      {error ? <p className="text-sm text-bad" role="alert">{error}</p> : null}
      <div className="grid gap-3 lg:grid-cols-3">
        <article className="card flex flex-col gap-3">
          <h2 className="font-serif text-2xl">Google Sheets</h2>
          <p className="text-sm text-muted">{integrations.sheets.mode === "live" ? "Connected" : "Not connected"}</p>
          <p className="text-sm leading-relaxed">{integrations.sheets.detail}</p>
          <Button onClick={onSheets} disabled={busy !== null || !data.access.canWrite} className="mt-auto">
            {busy === "sheets" ? "Reading the sheet" : "Refresh from Sheets"}
          </Button>
        </article>
        <article className="card">
          <h2 className="font-serif text-2xl">CSV upload</h2>
          <p className="mt-2 text-sm leading-relaxed">{integrations.csv.detail}</p>
          <p className="mt-2 text-sm">
            <a className="text-teal-deep" href="/sample-projects.csv">
              Download the sample file
            </a>
          </p>
          <form className="mt-3 grid gap-3" onSubmit={onCsv}>
            <label className="grid gap-1.5 text-sm">
              <span className="text-muted">CSV text</span>
              <textarea className="field min-h-28" value={csv} onChange={(event) => setCsv(event.target.value)} placeholder="Paste a CSV" />
            </label>
            <label className="text-sm text-muted">
              Or choose a file
              <input
                className="mt-1 block w-full text-sm"
                type="file"
                accept=".csv,text/csv"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const kind = file.type || "text/csv";
                  if (file.size > 200_000 || (kind && !kind.includes("csv") && kind !== "text/plain" && kind !== "application/vnd.ms-excel")) {
                    setError("Use a CSV file under 200 KB.");
                    return;
                  }
                  setCsv(await file.text());
                }}
              />
            </label>
            <Button type="submit" disabled={busy !== null || csv.trim() === "" || !data.access.canWrite}>
              {busy === "csv" ? "Importing" : "Import CSV"}
            </Button>
          </form>
        </article>
        <article className="card">
          <h2 className="font-serif text-2xl">Gmail</h2>
          <p className="mt-2 text-sm text-muted">{integrations.gmail.mode === "live" ? "Connected" : "Not connected"}</p>
          <p className="mt-2 text-sm leading-relaxed">{integrations.gmail.detail}</p>
          <ul className="mt-4 grid gap-2">
            {data.drafts.slice(0, 4).map((draft) => (
              <li key={draft.id} className="rounded-2xl bg-paper px-3 py-2 text-sm">
                <p className="font-medium">{draft.subject}</p>
                <p className="text-muted">
                  {draft.channel === "gmail" ? "Gmail draft" : "Saved in this app"} · {formatStamp(draft.createdAt)}
                </p>
              </li>
            ))}
            {data.drafts.length === 0 ? <li className="text-sm text-muted">No draft yet.</li> : null}
          </ul>
        </article>
      </div>
    </div>
  );
}
