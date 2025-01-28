import { getDashboardStats, getRevenueOrPipelineSeries, getRecentActivity } from "@/lib/actions/dashboard";
import { formatPaise } from "@/lib/payments";
import { getCurrentUser } from "@/lib/session";
import {
  Users,
  TrendingUp,
  CircleCheckBig,
  FileText,
  StickyNote,
  Phone,
  Mail,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RevenueChart } from "./revenue-chart";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };

const ACTIVITY_ICONS = {
  NOTE: { icon: StickyNote, color: "text-muted-foreground" },
  CALL: { icon: Phone, color: "text-[--chart-2]" },
  EMAIL: { icon: Mail, color: "text-[--chart-3]" },
  MEETING: { icon: Calendar, color: "text-amber-600" },
} as const;

export default async function DashboardPage() {
  const [user, stats, series, activities] = await Promise.all([
    getCurrentUser(),
    getDashboardStats(),
    getRevenueOrPipelineSeries(),
    getRecentActivity(10),
  ]);

  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Good {getGreeting()}, {user?.name?.split(" ")[0]}.
          </p>
        </div>
        <p className="text-sm text-muted-foreground hidden sm:block">{dateLabel}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          icon={Users}
          label="Total Clients"
          value={String(stats.clientCount)}
          delta="+2 this month"
          valueClassName="text-foreground"
        />
        <KpiCard
          icon={TrendingUp}
          label="Open Pipeline"
          value={formatPaise(stats.openPipelineValuePaise)}
          delta="Active opportunities"
          valueClassName="text-accent-foreground tabular-nums"
        />
        <KpiCard
          icon={CircleCheckBig}
          label="Won This Month"
          value={formatPaise(stats.wonThisMonthPaise)}
          delta="Keep going"
          valueClassName="text-primary tabular-nums"
        />
        <KpiCard
          icon={FileText}
          label="Outstanding"
          value={formatPaise(stats.outstandingInvoicesPaise)}
          delta="Invoices due"
          valueClassName={stats.outstandingInvoicesPaise > 0 ? "text-accent-foreground tabular-nums" : "text-foreground tabular-nums"}
        />
      </div>

      {/* Chart + Activity */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Revenue Chart */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Revenue Won</CardTitle>
            <p className="text-xs text-muted-foreground">Last 6 months — deals closed</p>
          </CardHeader>
          <CardContent>
            <RevenueChart data={series} />
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            <p className="text-xs text-muted-foreground">Across all clients</p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-80 overflow-y-auto px-6 pb-4">
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No activity yet.</p>
              ) : (
                <ul className="space-y-3 pt-1">
                  {activities.map((a) => {
                    const typeKey = a.type as keyof typeof ACTIVITY_ICONS;
                    const { icon: Icon, color } = ACTIVITY_ICONS[typeKey] ?? ACTIVITY_ICONS.NOTE;
                    return (
                      <li key={a.id} className="flex gap-3 items-start">
                        <div className="mt-0.5 shrink-0">
                          <Icon size={14} className={color} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/clients/${a.client.id}`}
                            className="text-xs font-medium hover:text-primary transition-colors truncate block"
                          >
                            {a.client.name}
                          </Link>
                          <p className="text-xs text-muted-foreground truncate">
                            {a.content.slice(0, 80)}{a.content.length > 80 ? "…" : ""}
                          </p>
                        </div>
                        <span className="text-[10px] text-muted-foreground shrink-0 pt-0.5">
                          {formatDistanceToNow(a.createdAt, { addSuffix: true })}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function KpiCard({
  icon: Icon,
  label,
  value,
  delta,
  valueClassName,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  delta: string;
  valueClassName?: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon size={16} className="text-primary" />
          </div>
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {label}
          </span>
        </div>
        <p className={`text-3xl font-bold ${valueClassName}`}>{value}</p>
        <p className="text-xs text-muted-foreground mt-2">{delta}</p>
      </CardContent>
    </Card>
  );
}
