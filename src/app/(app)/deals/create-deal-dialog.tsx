"use client";

import { useState, useTransition, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createDeal } from "@/lib/actions/deals";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import type { ClientRow } from "@/lib/actions/clients";

interface CreateDealFormValues {
  title: string;
  valuePaise: string;
  expectedCloseDate: string;
}

interface CreateDealDialogProps {
  children: React.ReactNode;
  clients: ClientRow[];
}

export function CreateDealDialog({ children, clients }: CreateDealDialogProps) {
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [stage, setStage] = useState("LEAD");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateDealFormValues>({
    defaultValues: { title: "", valuePaise: "", expectedCloseDate: "" },
  });

  const onSubmit = async (values: CreateDealFormValues) => {
    if (!clientId) {
      toast.error("Please select a client.");
      return;
    }

    const valuePaiseNum = Math.round(parseFloat(values.valuePaise || "0") * 100);

    startTransition(async () => {
      const result = await createDeal({
        clientId,
        title: values.title,
        valuePaise: valuePaiseNum,
        stage,
        expectedCloseDate: values.expectedCloseDate
          ? new Date(values.expectedCloseDate).toISOString()
          : null,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(`Deal "${values.title}" created.`);
      reset();
      setClientId("");
      setStage("LEAD");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={children as ReactElement} />
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Deal</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="d-title">
              Deal Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="d-title"
              placeholder="Website Redesign"
              {...register("title", { required: "Title is required" })}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-client">
              Client <span className="text-destructive">*</span>
            </Label>
            <Select value={clientId} onValueChange={(v) => { if (v) setClientId(v); }}>
              <SelectTrigger id="d-client">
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="d-value">Value (₹)</Label>
              <Input
                id="d-value"
                type="number"
                step="0.01"
                min="0"
                placeholder="50000"
                {...register("valuePaise")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-stage">Stage</Label>
              <Select value={stage} onValueChange={(v) => { if (v) setStage(v); }}>
                <SelectTrigger id="d-stage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LEAD">Lead</SelectItem>
                  <SelectItem value="QUALIFIED">Qualified</SelectItem>
                  <SelectItem value="PROPOSAL">Proposal</SelectItem>
                  <SelectItem value="WON">Won</SelectItem>
                  <SelectItem value="LOST">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-date">Expected Close Date</Label>
            <Input
              id="d-date"
              type="date"
              {...register("expectedCloseDate")}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1 h-11" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 h-11" disabled={isPending}>
              {isPending ? <Loader2 size={15} className="animate-spin mr-2" /> : null}
              Create Deal
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
