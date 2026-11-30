import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { authConfigured, readSessionToken, SESSION_COOKIE } from "@/lib/session";

export async function protectAdminPage(): Promise<void> {
  if (!authConfigured()) return;
  const jar = await cookies();
  if (!readSessionToken(jar.get(SESSION_COOKIE)?.value)) redirect("/login");
}
