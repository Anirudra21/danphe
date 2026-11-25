"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { adminFetch } from "@/lib/client-api";

/** Updates the signed-in user's own display name via PATCH /api/admin/profile. */
export function DisplayNameForm({ initialName }: { initialName: string }) {
  const { toast } = useToast();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const trimmed = name.trim();
  const dirty = trimmed !== initialName && trimmed.length >= 2;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmed.length < 2) {
      setError("Display name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 100) {
      setError("Display name must be 100 characters or fewer.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await adminFetch("/api/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: trimmed }),
      });
      toast({ title: "Display name updated" });
      // Refresh server components (page + shell header) with the new name.
      router.refresh();
    } catch (err) {
      toast({
        title: "Could not update name",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card aria-label="Display name">
      <CardHeader>
        <CardTitle className="font-heading text-base">Display name</CardTitle>
        <CardDescription>Shown in the admin header and the audit trail.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="grid gap-2 sm:max-w-md">
          <div className="grid gap-2">
            <Label htmlFor="display-name">Name</Label>
            <Input
              id="display-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              autoComplete="name"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "display-name-error" : undefined}
              disabled={loading}
            />
            {error ? (
              <p id="display-name-error" className="text-xs text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <Button type="submit" disabled={loading || !dirty} className="w-full sm:w-auto">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Saving...
              </>
            ) : (
              "Save name"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
