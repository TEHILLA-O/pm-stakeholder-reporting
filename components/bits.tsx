import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/lib/cn";
import { audienceLabel, ragLabel, statusLabel } from "@/lib/format";
import type { Audience, Rag, ReportStatus } from "@/lib/types";

const ragClass: Record<Rag, string> = {
  green: "bg-good-soft text-good",
  amber: "bg-amber-soft text-amber",
  red: "bg-bad-soft text-bad",
};

export function RagPill({ rag }: { rag: Rag }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium", ragClass[rag])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {ragLabel(rag)}
    </span>
  );
}

const statusClass: Record<ReportStatus, string> = {
  generated: "bg-mist text-teal-deep",
  reviewed: "bg-paper text-ink",
  draft_created: "bg-good-soft text-good",
};

export function StatusPill({ status }: { status: ReportStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium", statusClass[status])}>
      {statusLabel(status)}
    </span>
  );
}

export function AudiencePill({ audience }: { audience: Audience }) {
  return <span className="inline-flex rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-ink">{audienceLabel(audience)}</span>;
}

export function Delta({ current, prior, unit }: { current: number; prior: number; unit: "points" | "tasks" }) {
  const diff = current - prior;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  const amount = Math.abs(diff);
  const noun = unit === "points" ? (amount === 1 ? "point" : "points") : amount === 1 ? "task" : "tasks";
  const text = diff === 0 ? "Same as last week" : `${diff > 0 ? "Up" : "Down"} ${amount} ${noun} since last week`;
  return (
    <p className={cn("mt-2 flex items-center gap-1 text-xs", diff > 0 ? "text-good" : diff < 0 ? "text-bad" : "text-muted")}>
      <Icon className="size-3.5" aria-hidden />
      {text}
    </p>
  );
}

export const PIPELINE = [
  { href: "/projects", title: "Project data", copy: "Demo set, a CSV, or Google Sheets." },
  { href: "/reporting", title: "AI analysis", copy: "Status, risks, and the decisions in front of you." },
  { href: "/reporting", title: "Tailored reports", copy: "One brief each for executives, clients, and the team." },
  { href: "/reports", title: "Review", copy: "A person edits the words before they go anywhere." },
  { href: "/reports", title: "Email distribution", copy: "Gmail drafts only. Nothing is sent from here." },
];

export function Pipeline() {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {PIPELINE.map((step, index) => (
        <li key={step.title}>
          <Link href={step.href} className="card card-link press flex h-full flex-col gap-2 p-4">
            <span className="grid size-7 place-items-center rounded-full bg-mist text-sm font-medium text-teal-deep">{index + 1}</span>
            <span className="font-medium">{step.title}</span>
            <span className="text-sm leading-relaxed text-muted">{step.copy}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden>
      <div className="h-full origin-left bg-teal" style={{ width: "100%", transform: `scaleX(${width / 100})` }} />
    </div>
  );
}
