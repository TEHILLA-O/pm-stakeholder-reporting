"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";

export function LoginView() {
  const { data } = useWorkspace();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message || "Sign in failed.");
      router.push("/settings");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign in failed.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-md gap-6">
      <header>
        <h1 className="font-serif text-4xl tracking-tight">Admin sign in</h1>
        <p className="mt-2 text-muted">The password unlocks changes. Browsing the portfolio does not need it.</p>
      </header>
      {data.access.auth === "off" ? (
        <p className="card text-sm leading-relaxed">No admin password is set. This public demo stays read only.</p>
      ) : data.access.canWrite ? (
        <p className="card text-sm leading-relaxed">You are already signed in.</p>
      ) : (
        <form className="card grid gap-3" onSubmit={onSubmit}>
          <label className="grid gap-1.5 text-sm">
            <span className="text-muted">Password</span>
            <input
              className="field"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? (
            <p className="text-sm text-bad" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy || password.length === 0}>
            {busy ? "Checking" : "Sign in"}
          </Button>
        </form>
      )}
    </div>
  );
}
