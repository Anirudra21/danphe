"use client";

import { useCallback, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarCheck, Mail, UsersRound } from "lucide-react";
import { LeadsTable } from "@/components/admin/leads/leads-table";
import {
  LEAD_TYPES,
  type AssigneeOption,
  type LeadType,
} from "@/components/admin/leads/shared";

export interface LeadsSummary {
  demo: number;
  contact: number;
  newsletter: number;
}

/**
 * Top-level leads screen body: the three lead pipelines as tabs. Each tab
 * mounts a LeadsTable that talks to /api/admin/leads on its own (server-side
 * pagination, filters, sorting, bulk actions and the detail drawer).
 */
export function LeadsWorkspace({
  users,
  summary,
}: {
  users: AssigneeOption[];
  summary: LeadsSummary;
}) {
  const [counts, setCounts] = useState<LeadsSummary>(summary);

  const handleTotal = useCallback((type: LeadType, total: number) => {
    setCounts((prev) => (prev[type] === total ? prev : { ...prev, [type]: total }));
  }, []);

  const countBadge = (value: number) => (
    <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
      {value}
    </span>
  );

  return (
    <Tabs defaultValue="demo" className="gap-4">
      <TabsList className="h-auto w-full flex-wrap justify-start sm:w-auto">
        <TabsTrigger value="demo" className="gap-1.5 px-3 py-1.5 sm:flex-none">
          <CalendarCheck className="size-4" aria-hidden />
          Demo Requests{countBadge(counts.demo)}
        </TabsTrigger>
        <TabsTrigger value="contact" className="gap-1.5 px-3 py-1.5 sm:flex-none">
          <Mail className="size-4" aria-hidden />
          Contact Messages{countBadge(counts.contact)}
        </TabsTrigger>
        <TabsTrigger value="newsletter" className="gap-1.5 px-3 py-1.5 sm:flex-none">
          <UsersRound className="size-4" aria-hidden />
          Newsletter{countBadge(counts.newsletter)}
        </TabsTrigger>
      </TabsList>

      {LEAD_TYPES.map((type) => (
        <TabsContent key={type} value={type} className="mt-0">
          <LeadsTable type={type} users={users} onTotal={handleTotal} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
