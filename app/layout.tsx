import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";

import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import { workspacePayload } from "@/lib/store";

import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const dynamic = "force-dynamic";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "ProjectHub",
    template: "%s · ProjectHub",
  },
  description: "Tailored stakeholder reports from project data, reviewed by a person, then saved as email drafts.",
  applicationName: "ProjectHub",
  openGraph: {
    title: "ProjectHub",
    description: "Stakeholder briefs for executives, clients, and the team. A person reviews every draft.",
    type: "website",
    siteName: "ProjectHub",
  },
  twitter: {
    card: "summary_large_image",
    title: "ProjectHub",
    description: "Stakeholder briefs for executives, clients, and the team. A person reviews every draft.",
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initial = await workspacePayload();
  return (
    <html lang="en" className={`${figtree.variable} ${fraunces.variable}`}>
      <body className="font-sans antialiased">
        <WorkspaceProvider initial={initial}>
          <Shell>{children}</Shell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
