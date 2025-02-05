import { getClients } from "@/lib/actions/clients";
import { ClientsTable } from "./clients-table";
import { CreateClientDialog } from "./create-client-dialog";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Clients" };

interface ClientsPageProps {
  searchParams: Promise<{ search?: string; status?: string }>;
}

export default async function ClientsPage({ searchParams }: ClientsPageProps) {
  const params = await searchParams;
  const clients = await getClients({
    search: params.search,
    status: params.status,
  });

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {clients.length} {clients.length === 1 ? "client" : "clients"}
            {params.search ? ` matching "${params.search}"` : ""}
          </p>
        </div>
        <CreateClientDialog>
          <Button>
            <Plus size={16} className="mr-2" />
            New Client
          </Button>
        </CreateClientDialog>
      </div>

      <ClientsTable clients={clients} currentSearch={params.search ?? ""} currentStatus={params.status ?? ""} />
    </div>
  );
}
