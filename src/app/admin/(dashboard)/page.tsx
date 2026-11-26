import { getServerSession } from "next-auth";
import Link from "next/link";
import {
  Activity,
  Building2,
  CalendarCheck,
  ExternalLink,
  Mail,
  Newspaper,
  Pencil,
  PlusCircle,
  Puzzle,
  Settings,
  Trash2,
  Upload,
  UsersRound,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, type Permission, type Role } from "@/lib/rbac";
import { PageHeader } from "@/components/admin/page-header";
import { KpiCard, type KpiDelta } from "@/components/admin/overview/kpi-card";
import { LeadsChart, type LeadsPoint } from "@/components/admin/overview/leads-chart";
import {
  BreakdownCharts,
  type CountryDatum,
  type HospitalTypeDatum,
} from "@/components/admin/overview/breakdown-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Percentage change between the current and previous 30-day windows. */
function deltaOf(current: number, previous: number): KpiDelta {
  let percent = 0;
  if (previous > 0) {
    percent = Math.round(((current - previous) / previous) * 1000) / 10;
  } else if (current > 0) {
    percent = 100; // rendered as "New" / "+100%"
  }
  return { current, previous, percent };
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function timeAgo(date: Date): string {
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

/** "LOGIN_FAILED" -> "Login failed", "CREATE" -> "Create" */
function prettyAction(action: string): string {
  const words = action.toLowerCase().replace(/_/g, " ").split(" ").filter(Boolean);
  if (words.length === 0) return action;
  return words
    .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

const AUDIT_ICONS = { PlusCircle, Pencil, Trash2, Activity } as const;

function auditIcon(action: string) {
  if (action === "CREATE" || action.startsWith("CREATE")) return AUDIT_ICONS.PlusCircle;
  if (action === "UPDATE" || action.startsWith("UPDATE")) return AUDIT_ICONS.Pencil;
  if (action === "DELETE" || action.startsWith("DELETE")) return AUDIT_ICONS.Trash2;
  return AUDIT_ICONS.Activity;
}

interface QuickAction {
  label: string;
  href: string;
  icon: typeof Newspaper;
  permission?: Permission;
  external?: boolean;
}

const QUICK_ACTIONS: QuickAction[] = [
  { label: "View leads", href: "/admin/leads", icon: Newspaper, permission: "leads:read" },
  { label: "Add module", href: "/admin/content/modules", icon: Puzzle, permission: "content:write" },
  { label: "Upload media", href: "/admin/media", icon: Upload, permission: "media:write" },
  { label: "Site settings", href: "/admin/settings", icon: Settings, permission: "settings:read" },
  { label: "Public demo form", href: "/schedule-a-demo", icon: ExternalLink, external: true },
];

export default async function AdminOverviewPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user?.role ?? undefined) as Role | undefined;
  const canSeeContent = can(role, "content:read");
  // Leads and the audit trail stay restricted to their own permissions even on
  // the shared overview page (EDITOR sees content only, SALES sees leads only).
  const canSeeLeads = can(role, "leads:read");
  const canSeeAudit = can(role, "audit:read");

  const now = new Date();
  const currentStart = new Date(now.getTime() - 30 * DAY_MS);
  const prevStart = new Date(now.getTime() - 60 * DAY_MS);

  // Lead KPIs + chart source rows + breakdown (leads:read only) + activity
  // feed (audit:read only), in parallel.
  const leadCounts = canSeeLeads
    ? await Promise.all([
        db.demoRequest.count({ where: { status: "NEW", createdAt: { gte: currentStart } } }),
        db.demoRequest.count({ where: { status: "NEW", createdAt: { gte: prevStart, lt: currentStart } } }),
        db.contactMessage.count({ where: { status: "NEW", createdAt: { gte: currentStart } } }),
        db.contactMessage.count({ where: { status: "NEW", createdAt: { gte: prevStart, lt: currentStart } } }),
        db.newsletterSubscriber.count({ where: { createdAt: { gte: currentStart } } }),
        db.newsletterSubscriber.count({ where: { createdAt: { gte: prevStart, lt: currentStart } } }),
        db.demoRequest.findMany({ where: { createdAt: { gte: currentStart } }, select: { createdAt: true } }),
        db.contactMessage.findMany({ where: { createdAt: { gte: currentStart } }, select: { createdAt: true } }),
        db.newsletterSubscriber.findMany({ where: { createdAt: { gte: currentStart } }, select: { createdAt: true } }),
        db.demoRequest.findMany({ select: { country: true, hospitalType: true } }),
      ])
    : [0, 0, 0, 0, 0, 0, [], [], [], []];
  const [
    newDemos,
    prevNewDemos,
    newContacts,
    prevNewContacts,
    newSubscribers,
    prevNewSubscribers,
    demoDates,
    contactDates,
    subscriberDates,
    demoBreakdownRows,
  ] = leadCounts as [
    number, number, number, number, number, number,
    { createdAt: Date }[], { createdAt: Date }[], { createdAt: Date }[],
    { country: string; hospitalType: string }[],
  ];
  const auditEntries = canSeeAudit
    ? await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 })
    : [];

  // Content KPIs are only computed for roles with content:read.
  const [clientStats, moduleStats] = canSeeContent
    ? await Promise.all([
        Promise.all([
          db.client.count(),
          db.client.count({ where: { createdAt: { gte: currentStart } } }),
          db.client.count({ where: { createdAt: { gte: prevStart, lt: currentStart } } }),
        ]),
        Promise.all([
          db.module.count({ where: { published: true } }),
          db.module.count({ where: { published: true, createdAt: { gte: currentStart } } }),
          db.module.count({ where: { published: true, createdAt: { gte: prevStart, lt: currentStart } } }),
        ]),
      ])
    : [null, null];

  // --- Daily series (bucketed by UTC day, zeros filled) --------------------
  const series = new Map<string, LeadsPoint>();
  const firstDay = Date.parse(toUtcDayKey(currentStart));
  const lastDay = Date.parse(toUtcDayKey(now));
  for (let t = firstDay; t <= lastDay; t += DAY_MS) {
    const key = new Date(t).toISOString().slice(0, 10);
    series.set(key, { day: key, demos: 0, contacts: 0, subscribers: 0 });
  }
  for (const row of demoDates) {
    const point = series.get(toUtcDayKey(row.createdAt));
    if (point) point.demos += 1;
  }
  for (const row of contactDates) {
    const point = series.get(toUtcDayKey(row.createdAt));
    if (point) point.contacts += 1;
  }
  for (const row of subscriberDates) {
    const point = series.get(toUtcDayKey(row.createdAt));
    if (point) point.subscribers += 1;
  }
  const leadsData = [...series.values()];

  // --- Breakdowns (reduced in JS - the dataset is small) -------------------
  const countryCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  for (const row of demoBreakdownRows) {
    const country = row.country.trim();
    if (country) countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
    const type = row.hospitalType.trim();
    if (type) typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
  }
  const countryData: CountryDatum[] = [...countryCounts.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  const hospitalData: HospitalTypeDatum[] = [...typeCounts.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  const refreshLabel = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(now);

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Dashboard"
        description="Live overview of leads, content and activity."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
            <Activity className="h-3.5 w-3.5 text-primary" aria-hidden />
            Updated {refreshLabel}
          </span>
        }
      />

      {/* KPI row: 1 col mobile, 2 sm, 3 md, 5 xl */}
      <section aria-label="Key metrics (last 30 days)" className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {canSeeLeads ? (
          <>
            <KpiCard
              icon={CalendarCheck}
              label="New Demo Requests"
              value={newDemos}
              delta={deltaOf(newDemos, prevNewDemos)}
              hint="vs prev. 30 days"
            />
            <KpiCard
              icon={Mail}
              label="Unread Contact Messages"
              value={newContacts}
              delta={deltaOf(newContacts, prevNewContacts)}
              hint="vs prev. 30 days"
            />
            <KpiCard
              icon={UsersRound}
              label="Newsletter Subscribers"
              value={newSubscribers}
              delta={deltaOf(newSubscribers, prevNewSubscribers)}
              hint="vs prev. 30 days"
            />
          </>
        ) : null}
        {canSeeContent && clientStats && moduleStats ? (
          <>
            <KpiCard
              icon={Building2}
              label="Total Clients"
              value={clientStats[0]}
              delta={deltaOf(clientStats[1], clientStats[2])}
              hint="added last 30 days"
            />
            <KpiCard
              icon={Puzzle}
              label="Total Modules"
              value={moduleStats[0]}
              delta={deltaOf(moduleStats[1], moduleStats[2])}
              hint="published"
            />
          </>
        ) : null}
      </section>

      {canSeeLeads ? (
        <>
          <LeadsChart data={leadsData} />
          <BreakdownCharts countryData={countryData} hospitalData={hospitalData} />
        </>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent activity (audit:read only) */}
        {canSeeAudit ? (
        <Card className="lg:col-span-2" aria-label="Recent activity">
          <CardHeader>
            <CardTitle className="font-heading text-base">Recent activity</CardTitle>
            <CardDescription>Last 10 events from the audit trail</CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {auditEntries.length === 0 ? (
              <p className="px-6 pb-6 pt-2 text-center text-sm text-muted-foreground">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="max-h-96 divide-y divide-border overflow-y-auto border-t border-border">
                {auditEntries.map((entry) => {
                  const Icon = auditIcon(entry.action);
                  return (
                    <li key={entry.id} className="flex items-start gap-3 px-6 py-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="h-3.5 w-3.5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {prettyAction(entry.action)}
                          <span className="font-normal text-muted-foreground"> · {entry.entity}</span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {entry.actorEmail || "system"} · {timeAgo(entry.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
        ) : null}

        {/* Quick actions */}
        <Card aria-label="Quick actions">
          <CardHeader>
            <CardTitle className="font-heading text-base">Quick actions</CardTitle>
            <CardDescription>Jump to frequent tasks</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {QUICK_ACTIONS.filter((action) => !action.permission || can(role, action.permission)).map(
              (action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.href}
                    asChild
                    variant="outline"
                    className="h-10 w-full justify-start gap-2"
                  >
                    <Link
                      href={action.href}
                      {...(action.external ? { target: "_blank", rel: "noreferrer" } : {})}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="truncate">{action.label}</span>
                    </Link>
                  </Button>
                );
              }
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
