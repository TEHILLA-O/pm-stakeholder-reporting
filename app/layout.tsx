import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";

import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import { workspacePayload } from "@/lib/store";

import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "ProjectHub",
    template: "%s · ProjectHub",
  },
  description: "Tailored stakeholder reports from project data, reviewed by a person, then saved as email drafts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const initial = workspacePayload();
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
