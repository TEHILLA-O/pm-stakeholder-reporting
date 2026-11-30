import type { Metadata } from "next";

import { PrintView } from "@/components/views/print-view";

export const metadata: Metadata = { title: "Printable view" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PrintView id={id} />;
}
