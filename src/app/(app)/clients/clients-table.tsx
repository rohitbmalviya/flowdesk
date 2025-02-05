"use client";

import { useRouter, usePathname } from "next/navigation";
import { useCallback, useTransition } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreateClientDialog } from "./create-client-dialog";
import { Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ClientRow } from "@/lib/actions/clients";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-primary/10 text-primary border-primary/20",
  LEAD: "bg-accent text-accent-foreground border-accent",
  INACTIVE: "text-muted-foreground border-border",
};

interface ClientsTableProps {
  clients: ClientRow[];
  currentSearch: string;
  currentStatus: string;
}

export function ClientsTable({ clients, currentSearch, currentStatus }: ClientsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  const updateFilters = useCallback(
    (search: string, status: string) => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status && status !== "ALL") params.set("status", status);
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [router, pathname]
  );

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search clients..."
            defaultValue={currentSearch}
            className="pl-8"
            onChange={(e) => updateFilters(e.target.value, currentStatus)}
            aria-label="Search clients"
          />
        </div>
        <Select
          defaultValue={currentStatus || "ALL"}
          onValueChange={(val) => {
            if (val) updateFilters(currentSearch, val);
          }}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="LEAD">Lead</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-border rounded-xl">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <Users size={22} className="text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-base mb-1">No clients found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {currentSearch || currentStatus
              ? "Try adjusting your search or filters."
              : "Add your first client to get started."}
          </p>
          {!currentSearch && !currentStatus && (
            <CreateClientDialog>
              <Button size="sm">
                <Plus size={15} className="mr-2" />
                Add Client
              </Button>
            </CreateClientDialog>
          )}
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-semibold text-xs uppercase tracking-wider">Name</TableHead>
                <TableHead className="font-semibold text-xs uppercase tracking-wider hidden sm:table-cell">Company</TableHead>
                <TableHead className="font-semibold text-xs uppercase tracking-wider hidden md:table-cell">Email</TableHead>
                <TableHead className="font-semibold text-xs uppercase tracking-wider">Status</TableHead>
                <TableHead className="font-semibold text-xs uppercase tracking-wider hidden lg:table-cell">Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow
                  key={client.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => router.push(`/clients/${client.id}`)}
                >
                  <TableCell className="font-medium">
                    <Link
                      href={`/clients/${client.id}`}
                      className="hover:text-primary transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden sm:table-cell">
                    {client.company ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden md:table-cell">
                    {client.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("text-xs", STATUS_STYLES[client.status] ?? "text-muted-foreground")}
                    >
                      {client.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs hidden lg:table-cell">
                    {formatDistanceToNow(client.createdAt, { addSuffix: true })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
