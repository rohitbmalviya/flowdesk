"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Link from "next/link";
import { formatPaise } from "@/lib/payments";
import { updateInvoiceStatus, deleteInvoice } from "@/lib/actions/invoices";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Eye, FileText } from "lucide-react";
import { format, isPast } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { InvoiceRow } from "@/lib/actions/invoices";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground border-border",
  SENT: "bg-sky-50 text-sky-700 border-sky-200",
  PAID: "bg-primary/10 text-primary border-primary/20",
  OVERDUE: "bg-destructive/10 text-destructive border-destructive/20",
};

interface InvoicesTableProps {
  invoices: InvoiceRow[];
}

export function InvoicesTable({ invoices }: InvoicesTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const markStatus = (id: string, status: string, label: string) => {
    startTransition(async () => {
      const result = await updateInvoiceStatus(id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Invoice marked as ${label}.`);
      router.refresh();
    });
  };

  const handleDelete = (id: string, number: string) => {
    startTransition(async () => {
      const result = await deleteInvoice(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Invoice ${number} deleted.`);
      router.refresh();
    });
  };

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 border border-dashed border-border rounded-xl text-center">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
          <FileText size={22} className="text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-base mb-1">No invoices yet</h3>
        <p className="text-sm text-muted-foreground mb-4">Create your first invoice to get started.</p>
        <Button render={<Link href="/invoices/new" />} size="sm">
          Create Invoice
        </Button>
      </div>
    );
  }

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="font-semibold text-xs uppercase tracking-wider">Invoice #</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider">Client</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider hidden sm:table-cell">Issue Date</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider hidden md:table-cell">Due Date</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider text-right">Total</TableHead>
            <TableHead className="font-semibold text-xs uppercase tracking-wider">Status</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => {
            const isOverdueDue = invoice.status !== "PAID" && isPast(invoice.dueDate);
            return (
              <TableRow
                key={invoice.id}
                className={cn("hover:bg-muted/50 transition-colors", isPending && "opacity-60")}
              >
                <TableCell className="font-mono text-sm font-medium">
                  <Link href={`/invoices/${invoice.id}`} className="hover:text-primary transition-colors">
                    {invoice.number}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/clients/${invoice.clientId}`} className="hover:text-primary transition-colors text-sm">
                    {invoice.client.name}
                  </Link>
                  {invoice.client.company && (
                    <p className="text-xs text-muted-foreground">{invoice.client.company}</p>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground hidden sm:table-cell">
                  {format(invoice.issueDate, "dd MMM yyyy")}
                </TableCell>
                <TableCell className={cn("text-sm hidden md:table-cell", isOverdueDue ? "text-destructive font-medium" : "text-muted-foreground")}>
                  {format(invoice.dueDate, "dd MMM yyyy")}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums text-sm">
                  {formatPaise(invoice.totalPaise)}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn("text-xs", STATUS_STYLES[invoice.status] ?? "")}>
                    {invoice.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Invoice actions" />}>
                      <MoreHorizontal size={15} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Link href={`/invoices/${invoice.id}`} className="flex items-center gap-2 w-full">
                          <Eye size={14} />
                          View
                        </Link>
                      </DropdownMenuItem>
                      {invoice.status === "DRAFT" && (
                        <DropdownMenuItem
                          onClick={() => markStatus(invoice.id, "SENT", "Sent")}
                        >
                          Mark as Sent
                        </DropdownMenuItem>
                      )}
                      {invoice.status === "SENT" && (
                        <DropdownMenuItem
                          onClick={() => markStatus(invoice.id, "PAID", "Paid")}
                        >
                          Mark as Paid
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDelete(invoice.id, invoice.number)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
