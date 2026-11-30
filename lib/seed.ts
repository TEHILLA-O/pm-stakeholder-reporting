import { buildPipeline } from "@/lib/analysis";
import { documentLines } from "@/lib/draft-copy";
import { addDays } from "@/lib/dates";
import type {
  ClientAsk,
  Decision,
  DraftRecord,
  Milestone,
  Priority,
  Project,
  ReportRecord,
  Task,
  TaskStatus,
} from "@/lib/types";

export const STUDIO = {
  name: "Harbour and Pine",
  product: "ProjectHub",
  pm: "Nora Blake",
  role: "Delivery lead",
};

const EXECUTIVES = ["imani.cole@harbourpine.example", "felix.hart@harbourpine.example"];

const MAIL: Record<string, string> = {
  "Nora Blake": "nora.blake@harbourpine.example",
  "Jonah Ellis": "jonah.ellis@harbourpine.example",
  "Priya Raman": "priya.raman@harbourpine.example",
  "Leo Okonkwo": "leo.okonkwo@harbourpine.example",
  "Samir Adeyemi": "samir.adeyemi@harbourpine.example",
  "Helen Cho": "helen.cho@harbourpine.example",
};

interface TaskSeed {
  title: string;
  assignee: string;
  status: TaskStatus;
  priority: Priority;
  due: number;
  blocker?: string;
  ago?: number;
}

interface MilestoneSeed {
  name: string;
  due: number;
  status: Milestone["status"];
  ago?: number;
}

interface DecisionSeed {
  title: string;
  context: string;
  owner: string;
  due: number;
  status: Decision["status"];
}

interface AskSeed {
  ask: string;
  why: string;
  owner: string;
  due: number;
}

interface ProjectSeed {
  id: string;
  name: string;
  client: string;
  clientContact: string;
  clientEmail: string;
  summary: string;
  phase: string;
  lead: string;
  team: string[];
  start: number;
  end: number;
  progress: number;
  budgetPlanned: number;
  budgetSpent: number;
  budgetSpentPrior: number;
  weeklyProgress: number[];
  tasks: TaskSeed[];
  milestones: MilestoneSeed[];
  decisions: DecisionSeed[];
  clientAsks: AskSeed[];
}

function materialize(seed: ProjectSeed, now: Date): Project {
  const tasks: Task[] = seed.tasks.map((task, index) => ({
    id: `${seed.id}t${index + 1}`,
    title: task.title,
    assignee: task.assignee,
    status: task.status,
    priority: task.priority,
    due: addDays(now, task.due),
    blocker: task.blocker,
    completedDaysAgo: task.status === "done" ? (task.ago ?? 14) : undefined,
  }));
  const milestones: Milestone[] = seed.milestones.map((milestone, index) => ({
    id: `${seed.id}m${index + 1}`,
    name: milestone.name,
    due: addDays(now, milestone.due),
    status: milestone.status,
    completedDaysAgo: milestone.status === "done" ? (milestone.ago ?? 14) : undefined,
  }));
  const decisions: Decision[] = seed.decisions.map((decision, index) => ({
    id: `${seed.id}d${index + 1}`,
    title: decision.title,
    context: decision.context,
    owner: decision.owner,
    due: addDays(now, decision.due),
    status: decision.status,
  }));
  const clientAsks: ClientAsk[] = seed.clientAsks.map((ask, index) => ({
    id: `${seed.id}a${index + 1}`,
    ask: ask.ask,
    why: ask.why,
    owner: ask.owner,
    due: addDays(now, ask.due),
  }));
  return {
    id: seed.id,
    name: seed.name,
    client: seed.client,
    clientContact: seed.clientContact,
    clientEmail: seed.clientEmail,
    summary: seed.summary,
    phase: seed.phase,
    lead: seed.lead,
    team: seed.team,
    executiveEmails: EXECUTIVES,
    teamEmails: seed.team.map((name) => MAIL[name]).filter((email): email is string => Boolean(email)),
    start: addDays(now, seed.start),
    end: addDays(now, seed.end),
    progress: seed.progress,
    budgetPlanned: seed.budgetPlanned,
    budgetSpent: seed.budgetSpent,
    budgetSpentPrior: seed.budgetSpentPrior,
    currency: "GBP",
    tasks,
    milestones,
    decisions,
    clientAsks,
    weeklyProgress: seed.weeklyProgress,
    source: "mock",
  };
}

const PROJECTS: ProjectSeed[] = [
  {
    id: "keel",
    name: "Keel",
    client: "Northwater Mutual",
    clientContact: "Helen Voss",
    clientEmail: "helen.voss@northwater.example",
    summary: "A broker portal for marine policy quotes, endorsements, and claims status.",
    phase: "Build",
    lead: "Nora Blake",
    team: ["Nora Blake", "Jonah Ellis", "Priya Raman", "Leo Okonkwo"],
    start: -110,
    end: 100,
    progress: 76,
    budgetPlanned: 180000,
    budgetSpent: 121000,
    budgetSpentPrior: 116000,
    weeklyProgress: [48, 52, 57, 61, 66, 70, 73, 76],
    tasks: [
      { title: "Policy search", assignee: "Jonah Ellis", status: "done", priority: "medium", due: -20, ago: 21 },
      { title: "Quote layout", assignee: "Priya Raman", status: "done", priority: "medium", due: -16, ago: 16 },
      { title: "Endorsement form", assignee: "Priya Raman", status: "done", priority: "high", due: -12, ago: 12 },
      { title: "Broker handoff notes", assignee: "Nora Blake", status: "done", priority: "medium", due: -8, ago: 9 },
      { title: "Empty states for claims", assignee: "Priya Raman", status: "done", priority: "low", due: -6, ago: 6 },
      { title: "Fee guidance in the quote flow", assignee: "Leo Okonkwo", status: "done", priority: "medium", due: -3, ago: 3 },
      { title: "Claims timeline", assignee: "Jonah Ellis", status: "in_progress", priority: "high", due: 10 },
      { title: "Rating service connection", assignee: "Leo Okonkwo", status: "todo", priority: "high", due: 16 },
    ],
    milestones: [
      { name: "Policy search", due: -14, status: "done", ago: 14 },
      { name: "Claims timeline", due: 18, status: "upcoming" },
      { name: "Broker review", due: 40, status: "upcoming" },
    ],
    decisions: [
      {
        title: "Include the broker portal in this release",
        context: "The portal lets a broker finish a quote without calling the desk. It adds about three weeks.",
        owner: "Imani Cole",
        due: 24,
        status: "open",
      },
    ],
    clientAsks: [
      {
        ask: "Confirm the fee schedule",
        why: "The quote flow cannot lock a price without the fees.",
        owner: "Helen Voss",
        due: 12,
      },
    ],
  },
  {
    id: "lumen",
    name: "Lumen Clinics",
    client: "Lumen Health",
    clientContact: "David Adeyemi",
    clientEmail: "david.adeyemi@lumenhealth.example",
    summary: "Booking and clinic pages for a small group of neighbourhood clinics.",
    phase: "Design",
    lead: "Nora Blake",
    team: ["Nora Blake", "Priya Raman", "Leo Okonkwo"],
    start: -70,
    end: 80,
    progress: 41,
    budgetPlanned: 96000,
    budgetSpent: 38000,
    budgetSpentPrior: 35000,
    weeklyProgress: [12, 16, 20, 24, 28, 32, 37, 41],
    tasks: [
      { title: "Clinic research", assignee: "Nora Blake", status: "done", priority: "medium", due: -24, ago: 24 },
      { title: "Sitemap", assignee: "Priya Raman", status: "done", priority: "medium", due: -16, ago: 16 },
      { title: "Clinician profiles", assignee: "Leo Okonkwo", status: "done", priority: "medium", due: -9, ago: 9 },
      { title: "Booking wireframes", assignee: "Priya Raman", status: "in_progress", priority: "high", due: 8 },
      { title: "Visit notes", assignee: "Nora Blake", status: "in_progress", priority: "medium", due: 14 },
      {
        title: "Apply the approved color set",
        assignee: "Priya Raman",
        status: "blocked",
        priority: "high",
        due: 12,
        blocker: "Brand direction is not approved yet.",
      },
      { title: "Page frames", assignee: "Leo Okonkwo", status: "todo", priority: "medium", due: 20 },
    ],
    milestones: [
      { name: "Research readout", due: -18, status: "done", ago: 18 },
      { name: "Brand direction", due: 6, status: "at_risk" },
      { name: "Booking prototype", due: 28, status: "upcoming" },
    ],
    decisions: [
      {
        title: "Approve the clinic brand direction",
        context: "Layout and color are waiting on this choice.",
        owner: "David Adeyemi",
        due: 6,
        status: "open",
      },
    ],
    clientAsks: [
      {
        ask: "Approve the brand direction",
        why: "The page frames cannot be finished until the direction is chosen.",
        owner: "David Adeyemi",
        due: 6,
      },
    ],
  },
  {
    id: "orchard",
    name: "Orchard Pay",
    client: "Orchard Market",
    clientContact: "Maya Chen",
    clientEmail: "maya.chen@orchardmarket.example",
    summary: "A calmer checkout and refund flow for an online grocer.",
    phase: "Launch prep",
    lead: "Nora Blake",
    team: ["Nora Blake", "Jonah Ellis", "Priya Raman"],
    start: -130,
    end: 18,
    progress: 88,
    budgetPlanned: 140000,
    budgetSpent: 118000,
    budgetSpentPrior: 112000,
    weeklyProgress: [62, 68, 72, 76, 80, 83, 86, 88],
    tasks: [
      { title: "Basket", assignee: "Jonah Ellis", status: "done", priority: "high", due: -40, ago: 40 },
      { title: "Address step", assignee: "Jonah Ellis", status: "done", priority: "high", due: -30, ago: 30 },
      { title: "Delivery slots", assignee: "Priya Raman", status: "done", priority: "medium", due: -22, ago: 22 },
      { title: "Payment step", assignee: "Jonah Ellis", status: "done", priority: "critical", due: -16, ago: 16 },
      { title: "Order mail", assignee: "Nora Blake", status: "done", priority: "medium", due: -12, ago: 12 },
      { title: "Refund copy", assignee: "Priya Raman", status: "done", priority: "medium", due: -8, ago: 8 },
      { title: "Receipt", assignee: "Jonah Ellis", status: "done", priority: "low", due: -4, ago: 4 },
      { title: "Final pass on the refund flow", assignee: "Priya Raman", status: "in_progress", priority: "high", due: 6 },
    ],
    milestones: [
      { name: "Checkout rebuild", due: -10, status: "done", ago: 10 },
      { name: "Launch", due: 18, status: "upcoming" },
    ],
    decisions: [
      {
        title: "Freeze the refund copy",
        context: "The words are locked for launch.",
        owner: "Maya Chen",
        due: -12,
        status: "decided",
      },
    ],
    clientAsks: [
      {
        ask: "Confirm the refund copy is still right",
        why: "We want a last look before launch.",
        owner: "Maya Chen",
        due: 8,
      },
    ],
  },
  {
    id: "civic",
    name: "Civic Ledger",
    client: "Borough of Rowan",
    clientContact: "Ruth Okoye",
    clientEmail: "ruth.okoye@rowan.example",
    summary: "A grants portal for community groups applying to the borough.",
    phase: "Build",
    lead: "Nora Blake",
    team: ["Nora Blake", "Jonah Ellis", "Leo Okonkwo", "Priya Raman", "Helen Cho"],
    start: -120,
    end: 70,
    progress: 46,
    budgetPlanned: 220000,
    budgetSpent: 150000,
    budgetSpentPrior: 146000,
    weeklyProgress: [22, 28, 33, 37, 40, 43, 45, 46],
    tasks: [
      { title: "Grant form layout", assignee: "Priya Raman", status: "done", priority: "high", due: -30, ago: 30 },
      { title: "Eligibility questions", assignee: "Nora Blake", status: "done", priority: "high", due: -22, ago: 22 },
      { title: "Save and return", assignee: "Leo Okonkwo", status: "done", priority: "medium", due: -14, ago: 14 },
      { title: "Group account", assignee: "Jonah Ellis", status: "done", priority: "medium", due: -8, ago: 8 },
      { title: "Review screens", assignee: "Priya Raman", status: "in_progress", priority: "medium", due: 12 },
      {
        title: "Connect the council finance system",
        assignee: "Jonah Ellis",
        status: "blocked",
        priority: "critical",
        due: -2,
        blocker: "The council has not issued the service credentials.",
      },
      {
        title: "Map payment states",
        assignee: "Leo Okonkwo",
        status: "blocked",
        priority: "high",
        due: 8,
        blocker: "This waits on the finance connection.",
      },
      { title: "Pack the January guidance", assignee: "Nora Blake", status: "todo", priority: "medium", due: 21 },
    ],
    milestones: [
      { name: "Application form", due: -21, status: "done", ago: 21 },
      { name: "Finance system connection", due: -4, status: "missed" },
      { name: "January window", due: 40, status: "upcoming" },
    ],
    decisions: [
      {
        title: "Ship a manual payment step for the January window",
        context: "The finance connection is missed. A manual step would let groups still apply in January.",
        owner: "Imani Cole",
        due: 9,
        status: "open",
      },
    ],
    clientAsks: [
      {
        ask: "Confirm the grant categories",
        why: "The form needs the final list.",
        owner: "Ruth Okoye",
        due: 7,
      },
    ],
  },
  {
    id: "atelier",
    name: "Atelier Archive",
    client: "Atelier March",
    clientContact: "Claire March",
    clientEmail: "claire.march@ateliermarch.example",
    summary: "A reading room for the gallery archive, with artist biographies and public search.",
    phase: "Build",
    lead: "Nora Blake",
    team: ["Nora Blake", "Priya Raman", "Samir Adeyemi", "Leo Okonkwo"],
    start: -60,
    end: 70,
    progress: 70,
    budgetPlanned: 72000,
    budgetSpent: 44000,
    budgetSpentPrior: 41000,
    weeklyProgress: [30, 38, 44, 50, 56, 62, 66, 70],
    tasks: [
      { title: "Archive model", assignee: "Leo Okonkwo", status: "done", priority: "high", due: -28, ago: 28 },
      { title: "Collection import", assignee: "Samir Adeyemi", status: "done", priority: "high", due: -18, ago: 18 },
      { title: "Artist page", assignee: "Priya Raman", status: "done", priority: "medium", due: -12, ago: 12 },
      { title: "Search results", assignee: "Leo Okonkwo", status: "done", priority: "medium", due: -7, ago: 7 },
      { title: "Reading room layout", assignee: "Priya Raman", status: "done", priority: "medium", due: -3, ago: 3 },
      { title: "Biography gaps", assignee: "Nora Blake", status: "in_progress", priority: "high", due: 11 },
      { title: "Public launch checks", assignee: "Nora Blake", status: "todo", priority: "medium", due: 24 },
    ],
    milestones: [
      { name: "Collection import", due: -7, status: "done", ago: 7 },
      { name: "Public reading room", due: 24, status: "upcoming" },
    ],
    decisions: [],
    clientAsks: [
      {
        ask: "Send the remaining artist biographies",
        why: "Four artists are still missing from the reading room.",
        owner: "Claire March",
        due: 16,
      },
    ],
  },
  {
    id: "fieldnote",
    name: "Fieldnote",
    client: "Sable Institute",
    clientContact: "Owen Park",
    clientEmail: "owen.park@sable.example",
    summary: "A field research app that keeps working when the signal drops.",
    phase: "Prototype",
    lead: "Samir Adeyemi",
    team: ["Samir Adeyemi", "Nora Blake", "Leo Okonkwo"],
    start: -50,
    end: 90,
    progress: 45,
    budgetPlanned: 110000,
    budgetSpent: 54000,
    budgetSpentPrior: 50000,
    weeklyProgress: [10, 16, 22, 28, 33, 37, 41, 45],
    tasks: [
      { title: "Interview guide", assignee: "Samir Adeyemi", status: "done", priority: "high", due: -20, ago: 20 },
      { title: "Consent language", assignee: "Nora Blake", status: "done", priority: "high", due: -14, ago: 14 },
      { title: "Offline notes store", assignee: "Leo Okonkwo", status: "done", priority: "critical", due: -6, ago: 6 },
      { title: "Sync when the signal returns", assignee: "Leo Okonkwo", status: "in_progress", priority: "high", due: 12 },
      { title: "Researcher home", assignee: "Nora Blake", status: "in_progress", priority: "medium", due: 16 },
      {
        title: "Run the lab sessions",
        assignee: "Samir Adeyemi",
        status: "blocked",
        priority: "high",
        due: 9,
        blocker: "The device lab has no open booking this week.",
      },
      { title: "Trial script", assignee: "Samir Adeyemi", status: "todo", priority: "medium", due: 18 },
    ],
    milestones: [
      { name: "Interview kit", due: -12, status: "done", ago: 12 },
      { name: "Field trial", due: 14, status: "at_risk" },
    ],
    decisions: [
      {
        title: "Choose the offline storage approach",
        context: "The trial can use the simpler store if we choose it this month.",
        owner: "Samir Adeyemi",
        due: 22,
        status: "open",
      },
    ],
    clientAsks: [
      {
        ask: "Book the device lab for the trial week",
        why: "The trial scripts need a full day on the instruments.",
        owner: "Owen Park",
        due: 9,
      },
    ],
  },
  {
    id: "copperline",
    name: "Copperline",
    client: "Copperline Rail",
    clientContact: "Nina Ross",
    clientEmail: "nina.ross@copperline.example",
    summary: "An internal maintenance log for rail depot teams, now in care.",
    phase: "Care",
    lead: "Helen Cho",
    team: ["Helen Cho", "Jonah Ellis", "Nora Blake"],
    start: -200,
    end: 40,
    progress: 91,
    budgetPlanned: 64000,
    budgetSpent: 58000,
    budgetSpentPrior: 57000,
    weeklyProgress: [80, 82, 84, 86, 88, 89, 90, 91],
    tasks: [
      { title: "Depot log", assignee: "Jonah Ellis", status: "done", priority: "high", due: -80, ago: 80 },
      { title: "Fault codes", assignee: "Jonah Ellis", status: "done", priority: "high", due: -50, ago: 50 },
      { title: "Night roster view", assignee: "Helen Cho", status: "done", priority: "medium", due: -30, ago: 30 },
      { title: "Photo notes", assignee: "Nora Blake", status: "done", priority: "low", due: -16, ago: 16 },
      { title: "Care fixes from last month", assignee: "Jonah Ellis", status: "done", priority: "medium", due: -5, ago: 5 },
      { title: "Winter label tweaks", assignee: "Helen Cho", status: "in_progress", priority: "low", due: 12 },
    ],
    milestones: [
      { name: "Depot release", due: -30, status: "done", ago: 30 },
      { name: "Care review", due: 20, status: "upcoming" },
    ],
    decisions: [],
    clientAsks: [
      {
        ask: "Share the winter depot roster",
        why: "The care review is easier with the real names on shift.",
        owner: "Nina Ross",
        due: 18,
      },
    ],
  },
  {
    id: "paperkite",
    name: "Paper Kite",
    client: "Paper Kite Festival",
    clientContact: "Idris Bell",
    clientEmail: "idris.bell@paperkite.example",
    summary: "A campaign site for the winter festival, with the programme, the map, and tickets.",
    phase: "Build",
    lead: "Nora Blake",
    team: ["Nora Blake", "Priya Raman", "Leo Okonkwo"],
    start: -40,
    end: 30,
    progress: 44,
    budgetPlanned: 48000,
    budgetSpent: 21000,
    budgetSpentPrior: 19000,
    weeklyProgress: [8, 14, 20, 26, 32, 36, 40, 44],
    tasks: [
      { title: "Programme outline", assignee: "Nora Blake", status: "done", priority: "high", due: -16, ago: 16 },
      { title: "Festival map sketch", assignee: "Leo Okonkwo", status: "done", priority: "medium", due: -10, ago: 10 },
      { title: "Partner list", assignee: "Nora Blake", status: "done", priority: "low", due: -6, ago: 6 },
      { title: "Homepage layout", assignee: "Priya Raman", status: "in_progress", priority: "high", due: 8 },
      { title: "Event list", assignee: "Leo Okonkwo", status: "in_progress", priority: "medium", due: 10 },
      {
        title: "Place the photography on the homepage",
        assignee: "Priya Raman",
        status: "blocked",
        priority: "high",
        due: 6,
        blocker: "The festival pictures have not arrived.",
      },
      { title: "Ticket link", assignee: "Nora Blake", status: "todo", priority: "high", due: 14 },
    ],
    milestones: [
      { name: "Programme outline", due: -8, status: "done", ago: 8 },
      { name: "Homepage", due: 10, status: "at_risk" },
      { name: "Map page", due: 24, status: "upcoming" },
    ],
    decisions: [],
    clientAsks: [
      {
        ask: "Deliver the festival photography",
        why: "The homepage is waiting on real pictures.",
        owner: "Idris Bell",
        due: -3,
      },
    ],
  },
];

export function buildProjects(now = new Date()): Project[] {
  return PROJECTS.map((seed) => materialize(seed, now));
}

function hoursAgo(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
}

export function buildSeedReports(projects: Project[], now = new Date()): { reports: ReportRecord[]; drafts: DraftRecord[] } {
  const reports: ReportRecord[] = [];
  const drafts: DraftRecord[] = [];
  const plan: Array<{ id: string; hours: number; status: ReportRecord["status"][] }> = [
    { id: "civic", hours: 6, status: ["generated", "generated", "generated"] },
    { id: "orchard", hours: 24 * 5, status: ["reviewed", "draft_created", "reviewed"] },
  ];
  for (const item of plan) {
    const project = projects.find((entry) => entry.id === item.id);
    if (!project) continue;
    const pipeline = buildPipeline(project, now);
    const batchId = `seed${project.id}`;
    const createdAt = hoursAgo(now, item.hours);
    const audiences = [pipeline.executive, pipeline.client, pipeline.team] as const;
    audiences.forEach((content, index) => {
      const id = `seed${project.id}${content.audience}`;
      const status = item.status[index] ?? "generated";
      reports.push({
        id,
        batchId,
        projectId: project.id,
        projectName: project.name,
        client: project.client,
        audience: content.audience,
        createdAt,
        updatedAt: createdAt,
        status,
        wording: "rules",
        wordingNote: "The rules engine wrote this report from the project record.",
        content,
      });
      if (status === "draft_created") {
        drafts.push({
          id: `seeddraft${project.id}${content.audience}`,
          reportId: id,
          projectId: project.id,
          projectName: project.name,
          audience: content.audience,
          to: [project.clientEmail],
          subject: `${project.name} update for ${project.client}`,
          body: documentLines(project, content, now).join("\n"),
          createdAt,
          channel: "mock",
          status: "draft",
        });
      }
    });
  }
  return { reports, drafts };
}
