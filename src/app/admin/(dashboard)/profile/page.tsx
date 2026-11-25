import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarClock, KeyRound, LogIn, Mail, ShieldCheck, User } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRole, permissionsFor, ROLE_DESCRIPTIONS, ROLE_LABELS, type Permission, type Role } from "@/lib/rbac";
import { PageHeader } from "@/components/admin/page-header";
import { ChangePasswordForm } from "@/components/admin/profile/change-password-form";
import { DisplayNameForm } from "@/components/admin/profile/display-name-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

/** Permission groups shown in the permissions card. */
const PERMISSION_GROUPS: { label: string; description: string; permissions: Permission[] }[] = [
  {
    label: "Overview",
    description: "Access the admin dashboard overview",
    permissions: ["dashboard:read"],
  },
  {
    label: "Leads",
    description: "Demo requests, contact messages and newsletter subscribers",
    permissions: ["leads:read", "leads:write"],
  },
  {
    label: "Content",
    description: "Modules, clients, testimonials, FAQs, homepage, globe, pricing and downloads",
    permissions: ["content:read", "content:write", "downloads:write"],
  },
  {
    label: "Media",
    description: "Upload and manage media assets",
    permissions: ["media:read", "media:write"],
  },
  {
    label: "Settings",
    description: "Read and change site settings",
    permissions: ["settings:read", "settings:write"],
  },
  {
    label: "Users",
    description: "Manage admin users, roles and invites",
    permissions: ["users:read", "users:write"],
  },
  {
    label: "Audit",
    description: "View the audit trail",
    permissions: ["audit:read"],
  },
];

function formatDate(value: Date | null): string {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

export default async function AdminProfilePage() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) redirect("/admin/login");

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) redirect("/admin/login");

  const role: Role = isRole(user.role) ? user.role : "SALES";
  const granted = new Set<Permission>(permissionsFor(role));

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Profile"
        description="Your account details, password and permissions."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to dashboard
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Account info */}
        <Card aria-label="Account information">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-base">
              <User className="h-4 w-4 text-primary" aria-hidden />
              Account
            </CardTitle>
            <CardDescription>Your admin account on this site</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Name</dt>
                <dd className="mt-0.5 truncate text-sm font-medium text-foreground">{user.name}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Email</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  {user.email}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Role</dt>
                <dd className="mt-0.5">
                  <Badge className="gap-1">
                    <ShieldCheck className="h-3 w-3" aria-hidden />
                    {ROLE_LABELS[role]}
                  </Badge>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</dt>
                <dd className="mt-0.5">
                  <Badge variant={user.active ? "secondary" : "destructive"}>
                    {user.active ? "Active" : "Inactive"}
                  </Badge>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                  Account created
                </dt>
                <dd className="mt-0.5 text-sm text-foreground">{formatDate(user.createdAt)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <LogIn className="h-3.5 w-3.5" aria-hidden />
                  Last login
                </dt>
                <dd className="mt-0.5 text-sm text-foreground">{formatDate(user.lastLoginAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Permissions */}
        <Card aria-label="Your permissions">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-base">
              <KeyRound className="h-4 w-4 text-primary" aria-hidden />
              Permissions
            </CardTitle>
            <CardDescription>{ROLE_DESCRIPTIONS[role]}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-4">
              {PERMISSION_GROUPS.map((group) => {
                const owned = group.permissions.filter((p) => granted.has(p));
                if (owned.length === 0) return null;
                return (
                  <li key={group.label} className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-foreground">
                      {group.label}
                      {owned.map((permission) => (
                        <Badge key={permission} variant="secondary" className="font-mono text-[10px] font-normal">
                          {permission}
                        </Badge>
                      ))}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{group.description}</p>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      <DisplayNameForm initialName={user.name} />

      <ChangePasswordForm />
    </div>
  );
}
