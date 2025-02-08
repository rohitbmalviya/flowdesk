"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateClient } from "@/lib/actions/clients";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { Edit, Mail, Phone, Building2, Loader2, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClientDetail } from "@/lib/actions/clients";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-primary/10 text-primary border-primary/20",
  LEAD: "bg-accent text-accent-foreground border-accent",
  INACTIVE: "text-muted-foreground border-border",
};

interface ClientProfileProps {
  client: ClientDetail;
}

interface EditFormValues {
  name: string;
  company: string;
  email: string;
  phone: string;
  notes: string;
}

export function ClientProfile({ client }: ClientProfileProps) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState(client.status);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const { register, handleSubmit, reset } = useForm<EditFormValues>({
    defaultValues: {
      name: client.name,
      company: client.company ?? "",
      email: client.email ?? "",
      phone: client.phone ?? "",
      notes: client.notes ?? "",
    },
  });

  const onSubmit = async (values: EditFormValues) => {
    startTransition(async () => {
      const result = await updateClient(client.id, {
        name: values.name,
        company: values.company || null,
        email: values.email || null,
        phone: values.phone || null,
        notes: values.notes || null,
        status,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Client updated.");
      setEditing(false);
      router.refresh();
    });
  };

  const handleCancel = () => {
    reset();
    setStatus(client.status);
    setEditing(false);
  };

  if (!editing) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <CardTitle className="text-xl font-bold">{client.name}</CardTitle>
                <Badge
                  variant="outline"
                  className={cn("text-xs", STATUS_STYLES[client.status] ?? "")}
                >
                  {client.status}
                </Badge>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
              className="ml-2 shrink-0"
            >
              <Edit size={14} className="mr-1.5" />
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-2.5">
          {client.company && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 size={14} className="shrink-0" />
              <span>{client.company}</span>
            </div>
          )}
          {client.email && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail size={14} className="shrink-0" />
              <a href={`mailto:${client.email}`} className="hover:text-primary transition-colors">
                {client.email}
              </a>
            </div>
          )}
          {client.phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone size={14} className="shrink-0" />
              <span>{client.phone}</span>
            </div>
          )}
          {client.notes && (
            <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 mt-3 leading-relaxed">
              {client.notes}
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Edit Client</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="e-name">Name</Label>
              <Input id="e-name" {...register("name")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-company">Company</Label>
              <Input id="e-company" {...register("company")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="e-email">Email</Label>
              <Input id="e-email" type="email" {...register("email")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-phone">Phone</Label>
              <Input id="e-phone" type="tel" {...register("phone")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-status">Status</Label>
            <Select value={status} onValueChange={(v) => { if (v) setStatus(v as typeof status); }}>
              <SelectTrigger id="e-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LEAD">Lead</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-notes">Notes</Label>
            <Textarea id="e-notes" rows={3} {...register("notes")} />
          </div>
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
              <X size={14} className="mr-1.5" /> Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? <Loader2 size={14} className="animate-spin mr-1.5" /> : <Check size={14} className="mr-1.5" />}
              Save
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
