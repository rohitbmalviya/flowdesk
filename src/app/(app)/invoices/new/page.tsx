import { getClients } from "@/lib/actions/clients";
import { CreateInvoiceForm } from "./create-invoice-form";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New Invoice" };

export default async function NewInvoicePage() {
  const clients = await getClients({ status: "ACTIVE" });
  const allClients = clients.length > 0 ? clients : await getClients();

  return (
    <div className="px-6 py-8 max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6" aria-label="Breadcrumb">
        <Link href="/invoices" className="hover:text-foreground transition-colors">Invoices</Link>
        <ChevronRight size={14} />
        <span className="text-foreground font-medium">New Invoice</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight mb-6">New Invoice</h1>
      <CreateInvoiceForm clients={allClients} />
    </div>
  );
}
