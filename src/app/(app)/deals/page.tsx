import { getPipeline } from "@/lib/actions/deals";
import { getClients } from "@/lib/actions/clients";
import { formatPaise } from "@/lib/payments";
import { PipelineBoard } from "./pipeline-board";
import { CreateDealDialog } from "./create-deal-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pipeline" };

export default async function DealsPage() {
  const [pipeline, clients] = await Promise.all([
    getPipeline(),
    getClients(),
  ]);

  const totalOpenPaise = Object.entries(pipeline)
    .filter(([stage]) => stage !== "WON" && stage !== "LOST")
    .flatMap(([, deals]) => deals)
    .reduce((sum, d) => sum + d.valuePaise, 0);

  return (
    <div className="px-6 py-8 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pipeline</h1>
          <p className="text-sm mt-1">
            Open pipeline:{" "}
            <span className="font-semibold text-accent-foreground tabular-nums">
              {formatPaise(totalOpenPaise)}
            </span>
          </p>
        </div>
        <CreateDealDialog clients={clients}>
          <Button>
            <Plus size={16} className="mr-2" />
            New Deal
          </Button>
        </CreateDealDialog>
      </div>

      <PipelineBoard pipeline={pipeline} />
    </div>
  );
}
