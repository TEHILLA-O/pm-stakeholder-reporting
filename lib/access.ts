import type { AccessState } from "@/lib/types";

export function persistenceMode(): AccessState["persistence"] {
  if (process.env.STORE_FILE === "memory") return "demo";
  return process.env.DATABASE_URL ? "postgres" : "demo";
}

export function accessState(signedIn: boolean): AccessState {
  const authOn = Boolean(process.env.ADMIN_PASSWORD);
  if (signedIn) {
    return {
      persistence: persistenceMode(),
      auth: authOn ? "on" : "off",
      role: "admin",
      canWrite: true,
      notice: "",
    };
  }
  if (authOn) {
    return {
      persistence: persistenceMode(),
      auth: "on",
      role: "viewer",
      canWrite: false,
      notice: "Sign in to change reports, imports, and drafts. Browsing stays open.",
    };
  }
  return {
    persistence: persistenceMode(),
    auth: "off",
    role: "viewer",
    canWrite: false,
    notice: "This public demo is read only. You can browse the portfolio and the sample briefs. An admin password turns changes on.",
  };
}
