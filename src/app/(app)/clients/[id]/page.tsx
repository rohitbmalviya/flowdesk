import { notFound } from "next/navigation";
import { getClientById } from "@/lib/actions/clients";
import { formatPaise } from "@/lib/payments";
import { ClientProfile } from "./client-profile";
import { ActivityTimeline } from "./activity-timeline";
import { AddActivityDialog } from "./add-activity-dialog";
import { AiPanel } from "./ai-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Building2, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Client Detail" };

const STAGE_STYLES: Record<string, string> = {
  LEAD: "bg-amber-50 text-amber-700 border-amber-200",
  QUALIFIED: "bg-blue-50 text-blue-700 border-blue-200",
  PROPOSAL: "bg-indigo-50 text-indigo-700 border-indigo-200",
  WON: "bg-primary/10 text-primary border-primary/20",
  LOST: "bg-muted text-muted-foreground",
};

interface ClientDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientDetailPage({ params }: ClientDetailPageProps) {
  const { id } = await params;
  const client = await getClientById(id);

  if (!client) notFound();

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6" aria-label="Breadcrumb">
        <Link href="/clients" className="hover:text-foreground transition-colors">Clients</Link>
        <ChevronRight size={14} />
        <span className="text-foreground font-medium">{client.name}</span>
      </nav>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Left column */}
        <div className="lg:col-span-3 space-y-6">
          {/* Profile */}
          <ClientProfile client={client} />

          {/* Deals */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Deals</CardTitle>
                <span className="text-xs text-muted-foreground">{client.deals.length} deal{client.deals.length !== 1 ? "s" : ""}</span>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {client.deals.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">No deals yet.</p>
              ) : (
                <ul className="space-y-2">
                  {client.deals.map((deal) => (
                    <li key={deal.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/40 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{deal.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Building2 size={11} className="text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{client.company ?? client.name}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold tabular-nums text-accent-foreground">
                          {formatPaise(deal.valuePaise)}
                        </p>
                        {deal.expectedCloseDate && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {formatDistanceToNow(deal.expectedCloseDate, { addSuffix: true })}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-xs shrink-0 ${STAGE_STYLES[deal.stage] ?? ""}`}
                      >
                        {deal.stage}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Activity Timeline</CardTitle>
                <AddActivityDialog clientId={client.id} />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ActivityTimeline activities={client.activities} />
            </CardContent>
          </Card>
        </div>

        {/* Right column — AI Panel */}
        <div className="lg:col-span-2">
          <AiPanel clientId={client.id} clientName={client.name} />
        </div>
      </div>
    </div>
  );
}
