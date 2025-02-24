"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateInvoiceStatus } from "@/lib/actions/invoices";
import { Button } from "@/components/ui/button";
import { Printer, Send, CheckCircle2, Loader2 } from "lucide-react";
import type { InvoiceDetail } from "@/lib/actions/invoices";

interface InvoiceActionsProps {
  invoice: InvoiceDetail;
}

export function InvoiceActions({ invoice }: InvoiceActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handlePrint = () => {
    window.print();
  };

  const markStatus = (status: string, label: string) => {
    startTransition(async () => {
      const result = await updateInvoiceStatus(invoice.id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Invoice marked as ${label}.`);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <Button variant="outline" onClick={handlePrint} className="gap-2">
        <Printer size={15} />
        Print / Save as PDF
      </Button>

      {invoice.status === "DRAFT" && (
        <Button
          variant="outline"
          className="gap-2"
          disabled={isPending}
          onClick={() => markStatus("SENT", "Sent")}
        >
          {isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )}
          Mark as Sent
        </Button>
      )}

      {(invoice.status === "SENT" || invoice.status === "OVERDUE") && (
        <Button
          className="gap-2"
          disabled={isPending}
          onClick={() => markStatus("PAID", "Paid")}
        >
          {isPending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <CheckCircle2 size={15} />
          )}
          Mark as Paid
        </Button>
      )}
    </div>
  );
}
