"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Link from "next/link";
import { moveDealStage } from "@/lib/actions/deals";
import { formatPaise } from "@/lib/payments";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2 } from "lucide-react";
import { formatDistanceToNow, isPast } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { PipelineBoard as PipelineBoardType, DealWithClient } from "@/lib/actions/deals";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "WON", "LOST"] as const;
type Stage = typeof STAGES[number];

const COLUMN_STYLES: Record<Stage, { header: string; badge: string }> = {
  LEAD: {
    header: "text-amber-600",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  QUALIFIED: {
    header: "text-blue-600",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  PROPOSAL: {
    header: "text-indigo-600",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  WON: {
    header: "text-primary",
    badge: "bg-primary/10 text-primary border-primary/20",
  },
  LOST: {
    header: "text-muted-foreground",
    badge: "bg-muted text-muted-foreground border-border",
  },
};

interface PipelineBoardProps {
  pipeline: PipelineBoardType;
}

export function PipelineBoard({ pipeline }: PipelineBoardProps) {
  return (
    <div className="overflow-x-auto pb-4" role="region" aria-label="Pipeline board">
      <div className="flex flex-row gap-4 min-w-max pb-2">
        {STAGES.map((stage) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            deals={pipeline[stage]}
          />
        ))}
      </div>
    </div>
  );
}

function PipelineColumn({ stage, deals }: { stage: Stage; deals: DealWithClient[] }) {
  const styles = COLUMN_STYLES[stage];
  const totalPaise = deals.reduce((sum, d) => sum + d.valuePaise, 0);

  return (
    <div
      className="w-72 flex flex-col bg-muted/50 rounded-xl p-3 min-h-[480px]"
      aria-label={`${stage} column — ${deals.length} deal${deals.length !== 1 ? "s" : ""}`}
    >
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <span className={`text-xs font-semibold uppercase tracking-widest ${styles.header}`}>
          {stage}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">{formatPaise(totalPaise)}</span>
          <Badge variant="outline" className="text-[10px] h-5 px-1.5 bg-muted text-muted-foreground">
            {deals.length}
          </Badge>
        </div>
      </div>

      {/* Deal cards */}
      <div className="space-y-2 flex-1">
        {deals.length === 0 && (
          <p className="text-xs text-muted-foreground text-center pt-8 px-2">
            No deals in this stage
          </p>
        )}
        {deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} currentStage={stage} />
        ))}
      </div>
    </div>
  );
}

function DealCard({ deal, currentStage }: { deal: DealWithClient; currentStage: Stage }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleStageChange = (newStage: string) => {
    if (!newStage || newStage === currentStage) return;
    startTransition(async () => {
      const result = await moveDealStage(deal.id, newStage);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Deal moved to ${newStage}.`);
      router.refresh();
    });
  };

  const isOverdue =
    deal.expectedCloseDate && isPast(deal.expectedCloseDate) && currentStage !== "WON" && currentStage !== "LOST";

  const closeDateText = deal.expectedCloseDate
    ? formatDistanceToNow(deal.expectedCloseDate, { addSuffix: true })
    : null;

  return (
    <Card
      className={cn(
        "p-4 border hover:shadow-sm transition-all",
        currentStage === "WON" && "ring-1 ring-primary/30 bg-primary/5",
        currentStage === "LOST" && "opacity-60",
        isPending && "opacity-50 pointer-events-none"
      )}
    >
      <CardContent className="p-0 space-y-2.5">
        {/* Title */}
        <p className="text-sm font-semibold leading-snug line-clamp-2">{deal.title}</p>

        {/* Client */}
        <div className="flex items-center gap-1.5">
          <Building2 size={11} className="text-muted-foreground shrink-0" />
          <Link
            href={`/clients/${deal.client.id}`}
            className="text-xs text-muted-foreground hover:text-primary transition-colors truncate"
            onClick={(e) => e.stopPropagation()}
          >
            {deal.client.name}
          </Link>
        </div>

        {/* Value + date */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold tabular-nums text-accent-foreground">
            {formatPaise(deal.valuePaise)}
          </span>
          {closeDateText && (
            <span className={cn("text-[10px]", isOverdue ? "text-destructive font-medium" : "text-muted-foreground")}>
              {closeDateText}
            </span>
          )}
        </div>

        {/* Stage selector */}
        <Select value={currentStage} onValueChange={(v) => { if (v) handleStageChange(v); }}>
          <SelectTrigger
            size="sm"
            className="text-xs border-border/60"
            aria-label={`Move ${deal.title} to another stage`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STAGES.map((s) => (
              <SelectItem key={s} value={s} className="text-xs">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
}
