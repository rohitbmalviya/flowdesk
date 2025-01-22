"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  FileText,
  Zap,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/session";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/deals", label: "Pipeline", icon: TrendingUp },
  { href: "/invoices", label: "Invoices", icon: FileText },
];

interface AppSidebarProps {
  user: SessionUser;
  logoutAction: () => Promise<void>;
}

export function AppSidebar({ user, logoutAction }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 flex flex-col bg-sidebar border-r border-sidebar-border print:hidden">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-sidebar-border">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-sidebar-foreground hover:text-sidebar-primary transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center shrink-0">
            <Zap size={15} className="text-sidebar-primary-foreground" />
          </div>
          <div>
            <span className="font-semibold text-sm tracking-tight">FlowDesk</span>
            <p className="text-[10px] text-sidebar-foreground/40 leading-none mt-0.5">
              CRM & Invoicing
            </p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Main navigation">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-sidebar-primary/20 text-sidebar-primary font-medium"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 py-3 border-t border-sidebar-border">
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

      {/* User info */}
      <div className="px-4 py-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-sidebar-primary/30 flex items-center justify-center shrink-0">
            <span className="text-[10px] font-semibold text-sidebar-primary uppercase">
              {user.name.charAt(0)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-sidebar-foreground/80 truncate">{user.name}</p>
            <p className="text-[10px] text-sidebar-foreground/40 truncate">
              {user.company ?? user.email}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
