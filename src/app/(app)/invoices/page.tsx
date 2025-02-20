import { getInvoices } from "@/lib/actions/invoices";
import { formatPaise } from "@/lib/payments";
import { InvoicesTable } from "./invoices-table";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const invoices = await getInvoices();

  const draft = invoices.filter((i) => i.status === "DRAFT");
  const sent = invoices.filter((i) => i.status === "SENT");
  const paid = invoices.filter((i) => i.status === "PAID");
  const overdue = invoices.filter((i) => i.status === "OVERDUE");

  const outstanding = [...sent, ...overdue].reduce((s, i) => s + i.totalPaise, 0);

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Outstanding:{" "}
            <span className="font-semibold text-accent-foreground tabular-nums">
              {formatPaise(outstanding)}
            </span>
          </p>
        </div>
        <Link href="/invoices/new" className={cn(buttonVariants())}>
          <Plus size={16} className="mr-2" />
          New Invoice
        </Link>
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap gap-6 mb-6 p-4 bg-muted/50 rounded-xl border border-border">
        {[
          { label: "Draft", count: draft.length, value: null },
          { label: "Sent", count: sent.length, value: formatPaise(sent.reduce((s, i) => s + i.totalPaise, 0)) },
          { label: "Paid", count: paid.length, value: formatPaise(paid.reduce((s, i) => s + i.totalPaise, 0)) },
          { label: "Overdue", count: overdue.length, value: overdue.length > 0 ? formatPaise(overdue.reduce((s, i) => s + i.totalPaise, 0)) : null },
        ].map(({ label, count, value }) => (
          <div key={label} className="space-y-0.5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{label}</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-semibold tabular-nums">{count}</span>
              {value && <span className="text-sm text-muted-foreground tabular-nums">{value}</span>}
            </div>
          </div>
        ))}
      </div>

      <InvoicesTable invoices={invoices} />
    </div>
  );
}
