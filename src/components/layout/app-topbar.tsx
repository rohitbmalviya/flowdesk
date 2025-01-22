"use client";

import Link from "next/link";
import { Menu, Zap, LogOut } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/session";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/clients", label: "Clients" },
  { href: "/deals", label: "Pipeline" },
  { href: "/invoices", label: "Invoices" },
];

interface AppTopBarProps {
  user: SessionUser;
  logoutAction: () => Promise<void>;
}

export function AppTopBar({ user, logoutAction }: AppTopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      {/* Mobile top bar */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-sidebar border-b border-sidebar-border print:hidden">
        <Link href="/dashboard" className="flex items-center gap-2 text-sidebar-foreground">
          <div className="w-7 h-7 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Zap size={13} className="text-sidebar-primary-foreground" />
          </div>
          <span className="font-semibold text-sm">FlowDesk</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="text-sidebar-foreground/70 hover:text-sidebar-foreground"
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-sidebar border-b border-sidebar-border px-3 py-3 space-y-1 print:hidden">
          {NAV_ITEMS.map(({ href, label }) => {
            const isActive =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center px-3 py-2.5 rounded-lg text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-primary/20 text-sidebar-primary font-medium"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-sidebar-border">
            <p className="text-xs text-sidebar-foreground/50 px-3 pb-2">{user.email}</p>
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2.5 px-3 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-destructive"
              >
                <LogOut size={15} />
                Log out
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
