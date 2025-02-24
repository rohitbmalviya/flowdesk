import { notFound } from "next/navigation";
import { getInvoiceById } from "@/lib/actions/invoices";
import { getCurrentUser } from "@/lib/session";
import { formatPaise } from "@/lib/payments";
import { InvoiceActions } from "./invoice-actions";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invoice" };

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground border-border",
  SENT: "bg-sky-50 text-sky-700 border-sky-200",
  PAID: "bg-primary/10 text-primary border-primary/20",
  OVERDUE: "bg-destructive/10 text-destructive border-destructive/20",
};

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: InvoiceDetailPageProps) {
  const { id } = await params;
  const [invoice, user] = await Promise.all([
    getInvoiceById(id),
    getCurrentUser(),
  ]);

  if (!invoice) notFound();

  const totalPaise = invoice.totalPaise;

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      {/* Breadcrumb — screen only */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4 print:hidden" aria-label="Breadcrumb">
        <Link href="/invoices" className="hover:text-foreground transition-colors">Invoices</Link>
        <ChevronRight size={14} />
        <span className="text-foreground font-medium">{invoice.number}</span>
      </nav>

      {/* Action bar — screen only */}
      <InvoiceActions invoice={invoice} />

      {/* Invoice document */}
      <div
        id="invoice-print-area"
        className="bg-card border border-border shadow-md rounded-xl max-w-3xl mx-auto mt-6 print:shadow-none print:border-none print:rounded-none print:max-w-full print:mt-0"
      >
        {/* Header */}
        <div className="invoice-header p-8 border-b border-border print:border-black print:border-b-2">
          <div className="flex justify-between items-start">
            {/* From */}
            <div>
              <p className="text-xl font-bold tracking-tight">FlowDesk</p>
              {user?.company && <p className="text-sm text-muted-foreground mt-1">{user.company}</p>}
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>

            {/* Invoice meta */}
            <div className="text-right">
              <div className="flex items-center gap-3 justify-end">
                <p className="text-2xl font-bold uppercase tracking-wider text-muted-foreground">Invoice</p>
                <Badge variant="outline" className={cn("text-xs", STATUS_STYLES[invoice.status] ?? "")}>
                  {invoice.status}
                </Badge>
              </div>
              <p className="font-mono text-lg font-semibold mt-1">{invoice.number}</p>
              <div className="text-sm text-muted-foreground space-y-0.5 mt-2">
                <p>Issue: <span className="text-foreground font-medium">{format(invoice.issueDate, "dd MMM yyyy")}</span></p>
                <p>Due: <span className="text-foreground font-medium">{format(invoice.dueDate, "dd MMM yyyy")}</span></p>
              </div>
            </div>
          </div>

          {/* Print-only status stamp */}
          {invoice.status === "PAID" && (
            <div className="hidden print:block absolute top-20 right-16 border-2 border-green-700 text-green-700 font-bold text-2xl px-4 py-2 rotate-[-12deg] invoice-status-stamp">
              PAID
            </div>
          )}
          {invoice.status === "OVERDUE" && (
            <div className="hidden print:block absolute top-20 right-16 border-2 border-red-700 text-red-700 font-bold text-2xl px-4 py-2 rotate-[-12deg] invoice-status-stamp">
              OVERDUE
            </div>
          )}
        </div>

        {/* Bill To */}
        <div className="px-8 py-6 border-b border-border">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Bill To</p>
          <p className="font-semibold text-base">{invoice.client.name}</p>
          {invoice.client.company && <p className="text-sm text-muted-foreground">{invoice.client.company}</p>}
          {invoice.client.email && <p className="text-sm text-muted-foreground">{invoice.client.email}</p>}
        </div>

        {/* Line items */}
        <div className="px-8 py-6 border-b border-border">
          <table className="w-full text-sm invoice-table">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-3 w-8">#</th>
                <th className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-3">Description</th>
                <th className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-3 w-16">Qty</th>
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-3 w-28">Unit Price</th>
                <th className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-3 w-28">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={item.id} className="border-b border-border/50 last:border-0">
                  <td className="py-3 text-muted-foreground text-xs">{i + 1}</td>
                  <td className="py-3 text-foreground">{item.description}</td>
                  <td className="py-3 text-center text-muted-foreground">{item.quantity}</td>
                  <td className="py-3 text-right tabular-nums text-muted-foreground">{formatPaise(item.unitPrice)}</td>
                  <td className="py-3 text-right tabular-nums font-medium">{formatPaise(item.quantity * item.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="px-8 py-6">
          <div className="flex justify-end">
            <div className="space-y-2 min-w-[220px]">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums">{formatPaise(totalPaise)}</span>
              </div>
              <div className="invoice-total-row flex justify-between text-base font-bold border-t border-border pt-2">
                <span>Total</span>
                <span className="tabular-nums text-accent-foreground">{formatPaise(totalPaise)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">Notes</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{invoice.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
