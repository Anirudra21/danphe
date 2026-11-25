"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { ROLE_LABELS, ROLE_DESCRIPTIONS, type Role } from "@/lib/rbac";
import { Check, Copy, KeyRound, Loader2, ShieldCheck, UserPlus, Users } from "lucide-react";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  mustResetPassword: boolean;
  invitedBy: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CurrentUser {
  id: string;
  email: string;
}

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.string().trim().toLowerCase().email("Must be a valid email"),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "SALES"]),
  password: z
    .string()
    .trim()
    .min(10, "At least 10 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Needs a letter")
    .regex(/[0-9]/, "Needs a number")
    .optional()
    .or(z.literal("")),
});
type InviteForm = z.infer<typeof inviteSchema>;

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const ROLE_BADGES: Record<string, string> = {
  SUPER_ADMIN: "bg-primary/10 text-primary border-primary/30",
  EDITOR: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  SALES: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
};

/**
 * Users & roles management: invite, change role, activate/deactivate and
 * force password resets. Self-management and last-super-admin guards are
 * enforced by the API.
 */
export function UsersManager({
  initialUsers,
  viewer,
}: {
  initialUsers: AdminUserRow[];
  viewer: CurrentUser;
}) {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [tempCredentials, setTempCredentials] = useState<{ email: string; password: string; emailed: boolean } | null>(null);
  const [confirmRow, setConfirmRow] = useState<AdminUserRow | null>(null);
  const [confirmAction, setConfirmAction] = useState<"deactivate" | "activate" | "forceReset" | null>(null);

  const inviteForm = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { name: "", email: "", role: "EDITOR", password: "" },
  });

  async function patchUser(id: string, data: Partial<Pick<AdminUserRow, "role" | "active" | "mustResetPassword" | "name">>) {
    // Optimistic update, revert on failure.
    const previous = users;
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data } : u)));
    try {
      const res = await adminFetch<{ user: AdminUserRow }>(`/api/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      setUsers((prev) => prev.map((u) => (u.id === id ? res.user : u)));
    } catch (err) {
      setUsers(previous);
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function submitInvite(values: InviteForm) {
    setInviteBusy(true);
    try {
      const res = await adminFetch<{ user: AdminUserRow; tempPassword: string; emailed: boolean }>("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ ...values, password: values.password || undefined }),
      });
      setUsers((prev) => [...prev, res.user]);
      setInviteOpen(false);
      inviteForm.reset({ name: "", email: "", role: "EDITOR", password: "" });
      setTempCredentials({ email: res.user.email, password: res.tempPassword, emailed: res.emailed });
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 409) {
        inviteForm.setError("email", { message: e.message });
      } else {
        toast({ title: "Invite failed", description: e.message, variant: "destructive" });
      }
    } finally {
      setInviteBusy(false);
    }
  }

  async function runConfirm() {
    if (!confirmRow || !confirmAction) return;
    if (confirmAction === "deactivate") await patchUser(confirmRow.id, { active: false });
    if (confirmAction === "activate") await patchUser(confirmRow.id, { active: true });
    if (confirmAction === "forceReset") {
      await patchUser(confirmRow.id, { mustResetPassword: true });
      toast({ title: "Reset forced", description: `${confirmRow.email} must set a new password on next sign-in.` });
    }
    setConfirmRow(null);
    setConfirmAction(null);
  }

  const [copied, setCopied] = useState(false);
  async function copyPassword() {
    if (!tempCredentials) return;
    try {
      await navigator.clipboard.writeText(tempCredentials.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ title: "Copy failed", description: "Select the password and copy it manually.", variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      {/* Role matrix reference */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden /> Role permissions
          </CardTitle>
          <CardDescription>What each role can do in the dashboard.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
            <div key={role} className="rounded-lg border border-border bg-muted/40 p-3">
              <Badge variant="outline" className={`mb-1.5 ${ROLE_BADGES[role]}`}>
                {ROLE_LABELS[role]}
              </Badge>
              <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Users table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" aria-hidden /> Team
              <Badge variant="secondary" className="font-normal">
                {users.filter((u) => u.active).length} active
              </Badge>
            </CardTitle>
            <CardDescription>{users.length} accounts total.</CardDescription>
          </div>
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" aria-hidden /> Invite user
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<Users className="h-7 w-7" aria-hidden />} title="No users" description="Invite your first teammate." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <caption className="sr-only">Admin users and their roles</caption>
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="px-4 py-3 font-medium">User</th>
                    <th scope="col" className="px-4 py-3 font-medium">Role</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Last sign-in</th>
                    <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u.id === viewer.id;
                    return (
                      <tr key={u.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden>
                              {u.name.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {u.name}
                                {isSelf ? <span className="ml-1.5 text-xs text-muted-foreground">(you)</span> : null}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                              {u.mustResetPassword ? (
                                <Badge variant="outline" className="mt-1 px-1.5 text-[9px]">password reset pending</Badge>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            value={u.role}
                            onValueChange={(v) => {
                              if (v !== u.role) void patchUser(u.id, { role: v });
                            }}
                            disabled={isSelf || !u.active}
                          >
                            <SelectTrigger className="w-36" aria-label={`Role for ${u.email}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                                <SelectItem key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={u.active}
                              onCheckedChange={(v) => {
                                if (isSelf) {
                                  toast({ title: "Not allowed", description: "You cannot deactivate your own account.", variant: "destructive" });
                                  return;
                                }
                                setConfirmRow(u);
                                setConfirmAction(v ? "activate" : "deactivate");
                              }}
                              disabled={isSelf}
                              aria-label={`${u.active ? "Deactivate" : "Activate"} ${u.email}`}
                            />
                            <span className={`text-xs ${u.active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                              {u.active ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(u.lastLoginAt)}
                          {u.invitedBy ? (
                            <p className="text-[10px] text-muted-foreground/70">invited by {u.invitedBy}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setConfirmRow(u);
                              setConfirmAction("forceReset");
                            }}
                          >
                            <KeyRound className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Force reset
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite a user</DialogTitle>
            <DialogDescription>
              The account starts with a temporary password and must be changed on first sign-in.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={inviteForm.handleSubmit((v) => void submitInvite(v))}
          >
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Full name</Label>
              <Input id="invite-name" {...inviteForm.register("name")} aria-invalid={!!inviteForm.formState.errors.name} />
              {inviteForm.formState.errors.name ? (
                <p className="text-xs text-destructive">{inviteForm.formState.errors.name.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email</Label>
              <Input id="invite-email" type="email" {...inviteForm.register("email")} aria-invalid={!!inviteForm.formState.errors.email} />
              {inviteForm.formState.errors.email ? (
                <p className="text-xs text-destructive">{inviteForm.formState.errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-role">Role</Label>
              <Select
                value={inviteForm.watch("role")}
                onValueChange={(v) => inviteForm.setValue("role", v as InviteForm["role"])}
              >
                <SelectTrigger id="invite-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]} - {ROLE_DESCRIPTIONS[role].split(":")[0]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-password">Temporary password (optional)</Label>
              <Input id="invite-password" placeholder="Auto-generated when left empty" {...inviteForm.register("password")} />
              {inviteForm.formState.errors.password ? (
                <p className="text-xs text-destructive">{inviteForm.formState.errors.password.message}</p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)} disabled={inviteBusy}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteBusy}>
                {inviteBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <UserPlus className="mr-2 h-4 w-4" aria-hidden />}
                Create account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Temporary credentials dialog */}
      <Dialog open={tempCredentials !== null} onOpenChange={(v) => !v && setTempCredentials(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Account created</DialogTitle>
            <DialogDescription>
              {tempCredentials?.emailed
                ? "The sign-in details were emailed to the new user. This is the last time the password is shown."
                : "Share these sign-in details now - the password is not stored anywhere and cannot be recovered."}
            </DialogDescription>
          </DialogHeader>
          {tempCredentials ? (
            <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-4 font-mono text-sm">
              <p className="break-all">
                <span className="text-muted-foreground">email: </span>
                {tempCredentials.email}
              </p>
              <p className="flex items-center gap-2 break-all">
                <span className="text-muted-foreground">password: </span>
                <span className="font-semibold">{tempCredentials.password}</span>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => void copyPassword()} aria-label="Copy password">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                </Button>
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button onClick={() => setTempCredentials(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmations */}
      <ConfirmDialog
        open={confirmRow !== null && confirmAction !== null}
        onOpenChange={(v) => {
          if (!v) {
            setConfirmRow(null);
            setConfirmAction(null);
          }
        }}
        title={
          confirmAction === "deactivate"
            ? "Deactivate account?"
            : confirmAction === "activate"
              ? "Activate account?"
              : "Force password reset?"
        }
        description={
          confirmAction === "deactivate"
            ? `${confirmRow?.email} will immediately lose dashboard access (active sessions are ejected on their next request).`
            : confirmAction === "activate"
              ? `${confirmRow?.email} will be able to sign in again.`
              : `${confirmRow?.email} must set a new password the next time they sign in.`
        }
        confirmLabel={confirmAction === "deactivate" ? "Deactivate" : confirmAction === "activate" ? "Activate" : "Force reset"}
        onConfirm={() => void runConfirm()}
      />
    </div>
  );
}
