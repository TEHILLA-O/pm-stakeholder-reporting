"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  FolderKanban,
  LayoutDashboard,
  Library,
  Menu,
  MessagesSquare,
  Plug,
  Search,
  Settings,
  Workflow,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { TooltipProvider } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/reporting", label: "Stakeholder Reporting", icon: MessagesSquare },
  { href: "/reports", label: "Reports", icon: Library },
  { href: "/automation", label: "Automation", icon: Workflow },
  { href: "/integrations", label: "Integrations", icon: Plug },
  { href: "/settings", label: "Settings", icon: Settings },
];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0e7c6b" />
      <path d="M9 22.5V9.5h3.2v5.1h7.6V9.5H23v13h-3.2v-5.1H12.2v5.1H9Z" fill="#f4fbf8" />
    </svg>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-1" aria-label="Primary">
      {NAV.map((item) => {
        const Icon = item.icon;
        const current = active(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={current ? "page" : undefined}
            className={cn(
              "press flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/72",
              current && "bg-white/10 text-white",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="leading-tight">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="press mb-6 flex items-center gap-3 px-2">
      <Mark />
      <span>
        <span className="block font-serif text-lg leading-none text-white">ProjectHub</span>
        <span className="mt-1 block text-xs text-white/60">Harbour and Pine</span>
      </span>
    </Link>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, error, clearError } = useWorkspace();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;
  const print = pathname.endsWith("/print");

  if (print) return <>{children}</>;

  return (
    <TooltipProvider>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <div className="min-h-screen md:grid md:grid-cols-[248px_1fr]">
        <aside className="hidden bg-sidebar px-3 py-5 text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col">
          <Brand />
          <NavLinks />
          <p className="mt-auto px-3 text-xs leading-relaxed text-white/75">Drafts are never sent from here.</p>
        </aside>
        <div className="min-w-0">
          <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-md">
            <Dialog.Root open={open} onOpenChange={(next) => setMenuPath(next ? pathname : null)}>
              <Dialog.Trigger className="press grid size-11 place-items-center rounded-full border border-line bg-white md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="overlay" />
                <Dialog.Content className="drawer" aria-describedby={undefined}>
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <div className="mb-4 flex items-center justify-between">
                    <Brand />
                    <Dialog.Close className="press grid size-10 place-items-center rounded-full text-white" aria-label="Close menu">
                      <X className="size-5" />
                    </Dialog.Close>
                  </div>
                  <NavLinks onNavigate={() => setMenuPath(null)} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <form action="/projects" className="relative hidden sm:block">
              <label className="sr-only" htmlFor="site-search">
                Search projects
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input id="site-search" name="q" placeholder="Search projects" className="field h-10 w-56 rounded-full pl-9" />
            </form>
            {data.access.canWrite ? (
              <button
                type="button"
                className="press rounded-full bg-mist px-3 py-2 text-xs font-medium text-teal-deep"
                onClick={() => {
                  void fetch("/api/auth/logout", { method: "POST" }).finally(() => {
                    router.push("/");
                    router.refresh();
                  });
                }}
              >
                Sign out
              </button>
            ) : data.access.auth === "on" ? (
              <Link href="/login" className="press rounded-full bg-mist px-3 py-2 text-xs font-medium text-teal-deep">
                Sign in
              </Link>
            ) : null}
            <Link href="/settings" className="press rounded-full bg-mist px-3 py-2 text-xs font-medium text-teal-deep">
              Sample data
            </Link>
            </div>
          </header>
          {data.access.notice ? (
            <div className="no-print border-b border-line bg-mist px-4 py-3 text-sm text-teal-deep sm:px-8" role="status">
              <p className="mx-auto max-w-[1120px]">{data.access.notice}</p>
            </div>
          ) : null}
          {error ? (
            <div className="no-print mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 pt-4 text-sm text-bad sm:px-8" role="alert">
              <p>{error}</p>
              <button type="button" className="press underline" onClick={clearError}>
                Dismiss
              </button>
            </div>
          ) : null}
          <main id="main" className="px-4 py-6 sm:px-8 sm:py-8">
            <div className="mx-auto max-w-[1120px]">{children}</div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
