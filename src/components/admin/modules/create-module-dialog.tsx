"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import {
  CATEGORY_LABELS,
  MODULE_CATEGORIES,
  MODULE_SLUG_HINT,
  MODULE_SLUG_PATTERN,
  slugifyTitle,
  type ModuleAdminRow,
  type ModuleCategory,
} from "@/lib/modules";

const createSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150, "Title must be 150 characters or fewer"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(120, "Slug must be 120 characters or fewer")
    .regex(MODULE_SLUG_PATTERN, MODULE_SLUG_HINT),
  category: z.enum(MODULE_CATEGORIES),
  tagline: z.string().trim().max(200, "Tagline must be 200 characters or fewer"),
  published: z.boolean(),
});

type CreateValues = z.infer<typeof createSchema>;

const DEFAULTS: CreateValues = {
  title: "",
  slug: "",
  category: "CORE",
  tagline: "",
  published: false,
};

/**
 * "New module" dialog: compact creation form. After the module is created the
 * user is dropped straight into the full module editor.
 */
export function CreateModuleDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional callback instead of navigating (used by tests / custom flows). */
  onCreated?: (module: ModuleAdminRow) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [slugEdited, setSlugEdited] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: DEFAULTS,
  });

  const { register, watch, setValue, setError, formState, reset } = form;
  const errors = formState.errors;

  // Reset whenever the dialog opens.
  useEffect(() => {
    if (open) {
      reset(DEFAULTS);
      setSlugEdited(false);
      setServerError(null);
    }
  }, [open, reset]);

  // Auto-generate the slug from the title until the user edits it directly.
  useEffect(() => {
    if (!slugEdited) {
      setValue("slug", slugifyTitle(watch("title") ?? ""), { shouldValidate: formState.isSubmitted });
    }
  }, [watch("title"), slugEdited]);

  async function onSubmit(values: CreateValues) {
    setSubmitting(true);
    setServerError(null);
    try {
      const data = await adminFetch<{ module: ModuleAdminRow }>("/api/admin/modules", {
        method: "POST",
        body: JSON.stringify({
          title: values.title,
          slug: values.slug,
          category: values.category,
          tagline: values.tagline,
          published: values.published,
        }),
      });
      toast({
        title: "Module created",
        description: `${data.module.title} — continue editing the full content below.`,
      });
      onOpenChange(false);
      if (onCreated) onCreated(data.module);
      else router.push(`/admin/content/modules/${data.module.id}`);
    } catch (err) {
      const message = (err as Error).message || "Could not create the module";
      if ((err as Error & { status?: number }).status === 409) {
        setError("slug", { type: "manual", message: "This slug is already used by another module" });
      } else {
        setServerError(message);
      }
      toast({ title: "Could not create the module", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !submitting && onOpenChange(v)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New module</DialogTitle>
          <DialogDescription>
            Create the module, then add the description, features, media and SEO in the editor.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          aria-label="Create module"
        >
          <div className="space-y-1.5">
            <Label htmlFor="new-module-title">Title</Label>
            <Input
              id="new-module-title"
              placeholder="e.g. Patient Administration"
              autoComplete="off"
              maxLength={150}
              aria-invalid={!!errors.title}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.title.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-module-slug">Slug</Label>
            <div className="flex items-center gap-2">
              <span className="hidden shrink-0 text-sm text-muted-foreground sm:inline">/solution/</span>
              <Input
                id="new-module-slug"
                placeholder="patient-administration"
                autoComplete="off"
                maxLength={120}
                className="font-mono text-sm"
                aria-invalid={!!errors.slug}
                aria-describedby="new-module-slug-hint"
                {...register("slug", {
                  onChange: () => setSlugEdited(true),
                })}
              />
            </div>
            {errors.slug ? (
              <p className="text-xs text-destructive" role="alert">
                {errors.slug.message}
              </p>
            ) : (
              <p id="new-module-slug-hint" className="text-xs text-muted-foreground">
                {MODULE_SLUG_HINT} Auto-generated from the title.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-module-category">Category</Label>
              <Select
                value={watch("category")}
                onValueChange={(v) => setValue("category", v as ModuleCategory)}
              >
                <SelectTrigger id="new-module-category" aria-label="Category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {MODULE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CATEGORY_LABELS[c]} {c === "CORE" ? "(solution page)" : "(platform module)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-module-tagline">Tagline</Label>
              <Input
                id="new-module-tagline"
                placeholder="Short one-line summary"
                autoComplete="off"
                maxLength={200}
                aria-invalid={!!errors.tagline}
                {...register("tagline")}
              />
              {errors.tagline ? (
                <p className="text-xs text-destructive" role="alert">
                  {errors.tagline.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <div className="min-w-0">
              <Label htmlFor="new-module-published" className="text-sm font-medium">
                Publish immediately
              </Label>
              <p className="text-xs text-muted-foreground">
                Unpublished modules stay hidden from the public site.
              </p>
            </div>
            <Switch
              id="new-module-published"
              checked={watch("published")}
              onCheckedChange={(v) => setValue("published", v)}
              aria-label="Publish immediately"
            />
          </div>

          {serverError ? (
            <p className="text-sm text-destructive" role="alert">
              {serverError}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Plus className="mr-2 h-4 w-4" aria-hidden />
              )}
              Create module
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
