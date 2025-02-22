"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { createInvoice } from "@/lib/actions/invoices";
import { formatPaise } from "@/lib/payments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Loader2 } from "lucide-react";
import type { ClientRow } from "@/lib/actions/clients";

interface LineItem {
  description: string;
  quantity: string;
  unitPrice: string;
}

interface CreateInvoiceFormValues {
  clientId: string;
  issueDate: string;
  dueDate: string;
  notes: string;
  items: LineItem[];
}

interface CreateInvoiceFormProps {
  clients: ClientRow[];
}

export function CreateInvoiceForm({ clients }: CreateInvoiceFormProps) {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<CreateInvoiceFormValues>({
    defaultValues: {
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      notes: "",
      items: [{ description: "", quantity: "1", unitPrice: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchItems = watch("items");

  // Live total
  const totalPaise = watchItems.reduce((sum, item) => {
    const qty = parseInt(item.quantity || "0", 10);
    const price = Math.round(parseFloat(item.unitPrice || "0") * 100);
    return sum + (isNaN(qty) || isNaN(price) ? 0 : qty * price);
  }, 0);

  const onSubmit = async (values: CreateInvoiceFormValues) => {
    if (!clientId) {
      toast.error("Please select a client.");
      return;
    }

    const items = values.items.map((item) => ({
      description: item.description,
      quantity: parseInt(item.quantity || "1", 10),
      unitPrice: Math.round(parseFloat(item.unitPrice || "0") * 100),
    }));

    startTransition(async () => {
      const result = await createInvoice({
        clientId,
        issueDate: values.issueDate,
        dueDate: values.dueDate,
        notes: values.notes || undefined,
        items,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(`Invoice ${result.data.number} created.`);
      router.push(`/invoices/${result.data.id}`);
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Invoice Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Client */}
          <div className="space-y-1.5">
            <Label htmlFor="inv-client">
              Client <span className="text-destructive">*</span>
            </Label>
            <Select value={clientId} onValueChange={(v) => { if (v) setClientId(v); }}>
              <SelectTrigger id="inv-client">
                <SelectValue placeholder="Select client..." />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}{c.company ? ` — ${c.company}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="inv-issue">
                Issue Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="inv-issue"
                type="date"
                {...register("issueDate", { required: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-due">
                Due Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="inv-due"
                type="date"
                {...register("dueDate", { required: true })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-notes">Notes</Label>
            <Textarea
              id="inv-notes"
              rows={2}
              placeholder="Payment terms, bank details, etc."
              {...register("notes")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Line Items */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Line Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Column headers */}
          <div className="grid grid-cols-12 gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hidden sm:grid">
            <div className="col-span-6">Description</div>
            <div className="col-span-2 text-center">Qty</div>
            <div className="col-span-3">Unit Price (₹)</div>
            <div className="col-span-1" />
          </div>

          {fields.map((field, index) => {
            const qty = parseInt(watchItems[index]?.quantity || "0", 10);
            const price = parseFloat(watchItems[index]?.unitPrice || "0");
            const lineTotal = isNaN(qty) || isNaN(price) ? 0 : Math.round(qty * price * 100);

            return (
              <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-12 sm:col-span-6">
                  <Input
                    placeholder="Description"
                    {...register(`items.${index}.description`, { required: true })}
                    aria-label={`Item ${index + 1} description`}
                  />
                  {errors.items?.[index]?.description && (
                    <p className="text-xs text-destructive mt-1">Required</p>
                  )}
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="1"
                    {...register(`items.${index}.quantity`, { required: true, min: 1 })}
                    aria-label={`Item ${index + 1} quantity`}
                  />
                </div>
                <div className="col-span-7 sm:col-span-3">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    {...register(`items.${index}.unitPrice`, { required: true })}
                    aria-label={`Item ${index + 1} unit price`}
                  />
                  {lineTotal > 0 && (
                    <p className="text-xs text-muted-foreground mt-0.5 tabular-nums text-right">
                      = {formatPaise(lineTotal)}
                    </p>
                  )}
                </div>
                <div className="col-span-2 sm:col-span-1 flex justify-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => fields.length > 1 && remove(index)}
                    aria-label={`Remove item ${index + 1}`}
                    disabled={fields.length <= 1}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            );
          })}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => append({ description: "", quantity: "1", unitPrice: "" })}
          >
            <Plus size={14} />
            Add Line Item
          </Button>

          <Separator />

          {/* Totals */}
          <div className="flex justify-end">
            <div className="space-y-1.5 min-w-[200px]">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="tabular-nums font-medium">{formatPaise(totalPaise)}</span>
              </div>
              <div className="flex justify-between text-base font-bold border-t border-border pt-1.5">
                <span>Total</span>
                <span className="tabular-nums text-accent-foreground">{formatPaise(totalPaise)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button type="button" variant="outline" className="flex-1 h-11" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1 h-11" disabled={isPending}>
          {isPending ? <Loader2 size={15} className="animate-spin mr-2" /> : null}
          Create Invoice
        </Button>
      </div>
    </form>
  );
}
