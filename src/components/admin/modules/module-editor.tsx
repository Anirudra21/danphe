"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { MediaPickerField } from "@/components/admin/media/media-picker";
import { RichTextEditor } from "@/components/admin/modules/rich-text-editor";
import { FaqBuilder, type FaqPair } from "@/components/admin/modules/faq-builder";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ADDITIONAL_ICON_KEYS,
  ADDITIONAL_ICON_LABELS,
  CATEGORY_LABELS,
  MODULE_CATEGORIES,
  MODULE_SLUG_HINT,
  MODULE_SLUG_PATTERN,
  htmlToText,
  isAdditionalIconKey,
  slugifyTitle,
  type ModuleAdminRow,
  type ModuleCategory,
} from "@/lib/modules";

// ---------------------------------------------------------------------------
// Form schema (client mirror of the API validation)
// ---------------------------------------------------------------------------

const formSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150, "Title must be 150 characters or fewer"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(120, "Slug must be 120 characters or fewer")
    .regex(MODULE_SLUG_PATTERN, MODULE_SLUG_HINT),
  category: z.enum(MODULE_CATEGORIES),
  tagline: z.string().trim().max(200, "Tagline must be 200 characters or fewer"),
  description: z.string(),
  features: z.array(z.string()),
  keyFeatures: z.array(z.string()),
  iconPath: z.string(),
  imagePath: z.string(),
  imageAlt: z.string().trim().max(300, "Image alt text must be 300 characters or fewer"),
  seoTitle: z.string().trim().max(70, "SEO title must be 70 characters or fewer"),
  seoDescription: z.string().trim().max(200, "SEO description must be 200 characters or fewer"),
  published: z.boolean(),
  faqs: z.array(
    z.object({
      question: z.string().trim().min(3, "Questions must be at least 3 characters").max(300),
      answer: z.string().trim().min(3, "Answers must be at least 3 characters").max(3000),
    })
  ),
});

type FormValues = z.infer<typeof formSchema>;

interface MediaValue {
  path: string;
  publicUrl: string;
  altText?: string;
}

export interface ModuleEditorProps {
  module: ModuleAdminRow;
  faqs: FaqPair[];
  canWrite: boolean;
  /** Resolved public URLs for the initial icon/hero previews. */
  mediaUrls: { icon: string; image: string };
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Best-effort public URL for a stored media path (draft restore preview). */
function previewUrlFor(path: string): string {
  if (path.startsWith("/")) return path;
  return `/uploads/${path}`;
}

/** Deterministic JSON.stringify so draft comparison ignores key order. */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

/**
 * Full module editor: basics, rich-text description, drag-and-drop features
 * with key-feature stars, media (CORE) / icon key (ADDITIONAL), the
 * module-scoped FAQ builder, SEO fields, sticky save bar with autosaved
 * drafts (localStorage) and unsaved-changes guards.
 */
export function ModuleEditor({ module, faqs, canWrite, mediaUrls }: ModuleEditorProps) {
  const router = useRouter();
  const { toast } = useToast();

  const initialValues = useMemo<FormValues>(
    () => ({
      title: module.title,
      slug: module.slug,
      category: module.category,
      tagline: module.tagline,
      description: module.description,
      features: [...module.features],
      keyFeatures: [...module.keyFeatures],
      iconPath: module.iconPath,
      imagePath: module.imagePath,
      imageAlt: module.imageAlt,
      seoTitle: module.seoTitle ?? "",
      seoDescription: module.seoDescription ?? "",
      published: module.published,
      faqs: faqs.map((f) => ({ question: f.question, answer: f.answer })),
    }),
    [module, faqs]
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialValues,
  });
  const { register, watch, setValue, setError, formState, reset } = form;
  const errors = formState.errors;

  const [saving, setSaving] = useState(false);
  // Formatted after mount (locale/timezone differs between server and client,
  // which would otherwise cause a hydration mismatch).
  const [savedAt, setSavedAt] = useState<string | null>(null);
  useEffect(() => {
    setSavedAt(formatTime(new Date(module.updatedAt)));
  }, [module.updatedAt]);
  const [contentEpoch, setContentEpoch] = useState(0);
  const [iconMedia, setIconMedia] = useState<MediaValue | null>(() =>
    module.category === "CORE" && module.iconPath
      ? {
          path: module.iconPath,
          publicUrl: mediaUrls.icon || module.iconPath,
          altText: module.imageAlt,
        }
      : null
  );
  const [imageMedia, setImageMedia] = useState<MediaValue | null>(() =>
    module.category === "CORE" && module.imagePath
      ? { path: module.imagePath, publicUrl: mediaUrls.image || module.imagePath, altText: module.imageAlt }
      : null
  );

  // Draft banner state.
  const [draft, setDraft] = useState<{ savedAt: string; values: FormValues } | null>(null);

  // Navigation / destructive confirmations.
  const [backConfirm, setBackConfirm] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [duplicateConfirm, setDuplicateConfirm] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  const titleValue = watch("title");
  const categoryValue = watch("category");
  const slugValue = watch("slug");
  const publishedValue = watch("published");
  const featuresValues = watch("features");
  const keyFeaturesValue = watch("keyFeatures");
  const seoTitleValue = watch("seoTitle");
  const seoDescriptionValue = watch("seoDescription");
  const descriptionValue = watch("description");
  const faqsValue = watch("faqs");
  const iconPathWatched = watch("iconPath");
  // A restored draft is unsaved even though form.reset() clears the dirty
  // flag (the draft values become the new baseline).
  const [manualDirty, setManualDirty] = useState(false);
  const isDirty = formState.isDirty || manualDirty;

  const slugEditedRef = useRef(false);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const DRAFT_KEY = `module-draft-${module.id}`;

  // --- Slug auto-generation -------------------------------------------------

  useEffect(() => {
    if (slugEditedRef.current) return;
    const auto = slugifyTitle(titleValue ?? "");
    if (auto !== form.getValues("slug")) setValue("slug", auto);
  }, [titleValue, setValue, form]);

  // --- Keep iconPath coherent with the selected category --------------------

  useEffect(() => {
    if (categoryValue === "ADDITIONAL") {
      if (!isAdditionalIconKey(iconPathWatched)) {
        setValue("iconPath", "radiology", { shouldDirty: true });
      }
    } else if (isAdditionalIconKey(iconPathWatched)) {
      setValue("iconPath", "", { shouldDirty: true });
      setIconMedia(null);
    }
  }, [categoryValue]);

  // --- Autosaved draft (localStorage, debounced 3s) --------------------------

  useEffect(() => {
    const subscription = watch(() => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      draftTimerRef.current = setTimeout(() => {
        try {
          const values = form.getValues();
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), values }));
        } catch {
          // Storage full/unavailable — drafts are best-effort.
        }
      }, 3000);
    });
    return () => {
      subscription.unsubscribe();
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [watch, form, DRAFT_KEY]);

  // Detect an unsaved draft on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { savedAt: string; values: FormValues };
      if (stableStringify(parsed.values) !== stableStringify(initialValues)) {
        setDraft(parsed);
      } else {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      // Corrupt draft — ignore it.
    }
  }, [DRAFT_KEY, initialValues]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  }, [DRAFT_KEY]);

  function restoreDraft() {
    if (!draft) return;
    reset(draft.values);
    slugEditedRef.current = draft.values.slug !== slugifyTitle(draft.values.title);
    if (draft.values.category === "CORE") {
      setIconMedia(
        draft.values.iconPath
          ? { path: draft.values.iconPath, publicUrl: previewUrlFor(draft.values.iconPath), altText: draft.values.imageAlt }
          : null
      );
      setImageMedia(
        draft.values.imagePath
          ? { path: draft.values.imagePath, publicUrl: previewUrlFor(draft.values.imagePath), altText: draft.values.imageAlt }
          : null
      );
    }
    setContentEpoch((n) => n + 1);
    setDraft(null);
    setManualDirty(true);
    toast({ title: "Draft restored", description: "Remember to save the module." });
  }

  function discardDraft() {
    clearDraft();
    setDraft(null);
  }

  // --- Unsaved-changes guards -------------------------------------------------

  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function requestBack() {
    if (isDirty) setBackConfirm(true);
    else router.push("/admin/content/modules");
  }

  // --- Features --------------------------------------------------------------

  function updateFeature(index: number, value: string) {
    const features = [...form.getValues("features")];
    const prev = features[index] ?? "";
    features[index] = value;
    setValue("features", features, { shouldDirty: true });
    // Keep key features in sync when their feature text is edited.
    if (prev && value !== prev) {
      const keys = form.getValues("keyFeatures");
      if (keys.includes(prev)) {
        setValue("keyFeatures", keys.map((k) => (k === prev ? value : k)), { shouldDirty: true });
      }
    }
  }

  function toggleKeyFeature(featureValue: string) {
    const keys = form.getValues("keyFeatures");
    const isKey = keys.includes(featureValue);
    if (!isKey && keys.length >= 4) {
      toast({
        title: "Key features limit reached",
        description: "At most 4 features can be highlighted on the homepage explorer.",
        variant: "destructive",
      });
      return;
    }
    setValue(
      "keyFeatures",
      isKey ? keys.filter((k) => k !== featureValue) : [...keys, featureValue],
      { shouldDirty: true }
    );
  }

  function removeFeature(index: number) {
    const value = form.getValues("features")[index] ?? "";
    setValue(
      "features",
      form.getValues("features").filter((_, i) => i !== index),
      { shouldDirty: true }
    );
    if (value) {
      setValue("keyFeatures", form.getValues("keyFeatures").filter((k) => k !== value), {
        shouldDirty: true,
      });
    }
  }

  const featuresSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleFeaturesDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = Number(String(active.id).split("-")[1]);
    const newIndex = Number(String(over.id).split("-")[1]);
    if (Number.isNaN(oldIndex) || Number.isNaN(newIndex)) return;
    const moved = arrayMove(form.getValues("features"), oldIndex, newIndex);
    setValue("features", moved, { shouldDirty: true });
  }

  // --- FAQs -------------------------------------------------------------------

  function setFaqs(next: FaqPair[]) {
    setValue("faqs", next, { shouldDirty: true });
  }

  // --- Save -------------------------------------------------------------------

  async function onValid(data: FormValues) {
    setSaving(true);
    const features = data.features.map((f) => f.trim()).filter((f) => f.length > 0);
    const keyFeatures = data.keyFeatures.filter((k) => features.includes(k)).slice(0, 4);
    try {
      const res = await adminFetch<{ module: ModuleAdminRow; faqs: { question: string; answer: string }[] }>(
        `/api/admin/modules/${module.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            ...data,
            features,
            keyFeatures,
            iconPath: data.iconPath.trim(),
            imagePath: data.imagePath.trim(),
            imageAlt: data.imageAlt.trim(),
            tagline: data.tagline.trim(),
            seoTitle: data.seoTitle.trim() || null,
            seoDescription: data.seoDescription.trim() || null,
            faqs: data.faqs.map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
          }),
        }
      );
      setSavedAt(formatTime(new Date()));
      clearDraft();
      setManualDirty(false);
      reset(
        {
          ...data,
          features,
          keyFeatures,
          description: res.module.description,
          faqs: res.faqs.map((f) => ({ question: f.question, answer: f.answer })),
        },
        { keepDirty: false }
      );
      setContentEpoch((n) => n + 1);
      toast({ title: "Module saved", description: res.module.title });
      router.refresh();
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 409) {
        setError("slug", { type: "manual", message: "This slug is already used by another module" });
        toast({
          title: "Slug already taken",
          description: "Choose a different slug and save again.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Could not save the module",
          description: (err as Error).message,
          variant: "destructive",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function onInvalid() {
    toast({
      title: "Please fix the highlighted fields",
      description: "Some values are missing or too long.",
      variant: "destructive",
    });
  }

  // --- Duplicate / delete -----------------------------------------------------

  function requestDuplicate() {
    if (isDirty) setDuplicateConfirm(true);
    else void duplicate();
  }

  async function duplicate() {
    setDuplicating(true);
    try {
      const data = await adminFetch<{ module: ModuleAdminRow }>(
        `/api/admin/modules/${module.id}/duplicate`,
        { method: "POST" }
      );
      toast({ title: "Module duplicated", description: data.module.title });
      router.push(`/admin/content/modules/${data.module.id}`);
    } catch (err) {
      toast({
        title: "Could not duplicate the module",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setDuplicating(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/modules/${module.id}`, { method: "DELETE" });
      clearDraft();
      toast({ title: "Module deleted", description: module.title });
      router.push("/admin/content/modules");
    } catch (err) {
      toast({
        title: "Could not delete the module",
        description: (err as Error).message,
        variant: "destructive",
      });
      setDeleting(false);
    }
  }

  // --- Render -------------------------------------------------------------------

  const plainPreview = htmlToText(descriptionValue || "");

  return (
    <div className="min-w-0">
      <PageHeader
        title={module.title}
        description={`Module editor · ${categoryValue === "CORE" ? `/solution/${slugValue}` : "/solutions platform module"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={requestBack}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
              Back to modules
            </Button>
            {categoryValue === "CORE" ? (
              <Button type="button" variant="outline" asChild>
                <a
                  href={`/solution/${slugValue}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${module.title} on the public site (opens in a new tab)`}
                >
                  <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
                  View on site
                </a>
              </Button>
            ) : null}
            {canWrite ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={requestDuplicate}
                  disabled={duplicating}
                >
                  {duplicating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" aria-hidden />
                  )}
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen(true)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                  Delete
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      {/* Status meta strip */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant={categoryValue === "CORE" ? "secondary" : "outline"}>
          {CATEGORY_LABELS[categoryValue]}
        </Badge>
        {publishedValue ? (
          <Badge className="bg-primary/10 text-primary hover:bg-primary/10">Published</Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            Draft
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">Last saved {savedAt ?? "—"}</span>
      </div>

      {/* Draft restore banner */}
      {draft ? (
        <div
          role="alert"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200 sm:flex-row sm:items-center"
        >
          <div className="min-w-0">
            <p className="font-semibold">Unsaved draft found</p>
            <p className="text-xs">
              A draft from {new Date(draft.savedAt).toLocaleString()} differs from the saved module.
              Restore it?
            </p>
          </div>
          <div className="flex shrink-0 gap-2 sm:ml-auto">
            <Button type="button" size="sm" variant="outline" onClick={discardDraft}>
              Discard
            </Button>
            <Button type="button" size="sm" onClick={restoreDraft}>
              Restore draft
            </Button>
          </div>
        </div>
      ) : null}

      <form noValidate onSubmit={form.handleSubmit(onValid, onInvalid)} aria-label="Edit module">
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Main column */}
          <div className="min-w-0 space-y-6 xl:col-span-2">
            {/* 1. Basics */}
            <Card>
              <CardHeader>
                <CardTitle>Basics</CardTitle>
                <CardDescription>Title, URL slug and visibility.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="module-title">Title</Label>
                    <Input
                      id="module-title"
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
                    <Label htmlFor="module-slug">Slug</Label>
                    <Input
                      id="module-slug"
                      autoComplete="off"
                      maxLength={120}
                      className="font-mono text-sm"
                      aria-invalid={!!errors.slug}
                      aria-describedby="module-slug-hint"
                      {...register("slug", { onChange: () => (slugEditedRef.current = true) })}
                    />
                    {errors.slug ? (
                      <p className="text-xs text-destructive" role="alert">
                        {errors.slug.message}
                      </p>
                    ) : (
                      <p id="module-slug-hint" className="text-xs text-muted-foreground">
                        {MODULE_SLUG_HINT}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="module-tagline">Tagline</Label>
                    <Input
                      id="module-tagline"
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
                  <div className="space-y-1.5">
                    <Label htmlFor="module-category">Category</Label>
                    <Select
                      value={categoryValue}
                      onValueChange={(v) => setValue("category", v as ModuleCategory, { shouldDirty: true })}
                      disabled={!canWrite}
                    >
                      <SelectTrigger id="module-category" aria-label="Category">
                        <SelectValue />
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
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                  <div className="min-w-0">
                    <Label htmlFor="module-published" className="text-sm font-medium">
                      Published
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Unpublished modules stay hidden from the public site.
                    </p>
                  </div>
                  <Switch
                    id="module-published"
                    checked={publishedValue}
                    onCheckedChange={(v) => setValue("published", v, { shouldDirty: true })}
                    disabled={!canWrite}
                    aria-label="Publish module"
                  />
                </div>
              </CardContent>
            </Card>

            {/* 2. Description */}
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
                <CardDescription>
                  Rich text for the solution page. HTML is sanitized on save; the plain-text mirror
                  is derived automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {canWrite ? (
                  <RichTextEditor
                    label="Module description"
                    value={descriptionValue ?? ""}
                    onChange={(html) => setValue("description", html, { shouldDirty: true })}
                    resetKey={contentEpoch}
                  />
                ) : (
                  <div
                    className="admin-richtext"
                    dangerouslySetInnerHTML={{ __html: module.description || "<p>No description.</p>" }}
                  />
                )}
                <p className="text-xs text-muted-foreground">
                  Plain text preview:{" "}
                  <span className="text-foreground">
                    {plainPreview ? `${plainPreview.slice(0, 160)}${plainPreview.length > 160 ? "..." : ""}` : "empty"}
                  </span>
                </p>
              </CardContent>
            </Card>

            {/* 3. Features */}
            <Card>
              <CardHeader>
                <CardTitle>Features</CardTitle>
                <CardDescription>
                  Drag to reorder. Star up to {4} features as key features for the homepage module
                  explorer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <DndContext
                  id="module-features"
                  sensors={featuresSensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleFeaturesDragEnd}
                >
                  <SortableContext
                    items={(featuresValues ?? []).map((_, i) => `feature-${i}`)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ul className="space-y-2">
                      {(featuresValues ?? []).map((value, index) => (
                        <SortableFeatureRow
                          key={`feature-${index}`}
                          fieldId={`feature-${index}`}
                          index={index}
                          value={value}
                          isKey={keyFeaturesValue?.includes(value) ?? false}
                          keyCount={keyFeaturesValue?.length ?? 0}
                          canWrite={canWrite}
                          onChange={(v) => updateFeature(index, v)}
                          onToggleKey={() => toggleKeyFeature(value)}
                          onRemove={() => removeFeature(index)}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                </DndContext>
                {canWrite ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setValue("features", [...form.getValues("features"), ""], { shouldDirty: true })}
                  >
                    <Plus className="mr-2 h-4 w-4" aria-hidden />
                    Add feature
                  </Button>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {(featuresValues ?? []).length} features · {keyFeaturesValue?.length ?? 0}/4 key
                  features
                </p>
              </CardContent>
            </Card>

            {/* 5. Module FAQs */}
            <Card>
              <CardHeader>
                <CardTitle>Module FAQs</CardTitle>
                <CardDescription>
                  Questions shown on this module&apos;s solution page. Saved with the module.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FaqBuilder
                  faqs={faqsValue ?? []}
                  onChange={setFaqs}
                  canWrite={canWrite}
                  error={
                    errors.faqs
                      ? "Check the FAQ questions and answers (3-3000 characters each)."
                      : undefined
                  }
                />
              </CardContent>
            </Card>
          </div>

          {/* Side column */}
          <div className="min-w-0 space-y-6">
            {/* 4. Media / icon */}
            <Card>
              <CardHeader>
                <CardTitle>{categoryValue === "CORE" ? "Media" : "Icon"}</CardTitle>
                <CardDescription>
                  {categoryValue === "CORE"
                    ? "Icon and hero image for the solution page."
                    : "Platform modules render a lucide icon from a fixed key set."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {categoryValue === "CORE" ? (
                  <>
                    <MediaPickerField
                      label="Icon"
                      folder="images/modules/icons"
                      kind="image"
                      aspect="square"
                      value={iconMedia}
                      onChange={(media) => {
                        setIconMedia(media);
                        setValue("iconPath", media?.path ?? "", { shouldDirty: true });
                      }}
                    />
                    <MediaPickerField
                      label="Hero image"
                      folder="images/modules"
                      kind="image"
                      aspect="wide"
                      value={imageMedia}
                      onChange={(media) => {
                        setImageMedia(media);
                        setValue("imagePath", media?.path ?? "", { shouldDirty: true });
                      }}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="module-image-alt">Image alt text</Label>
                      <Input
                        id="module-image-alt"
                        placeholder="Describes the hero image for screen readers"
                        maxLength={300}
                        aria-invalid={!!errors.imageAlt}
                        {...register("imageAlt")}
                      />
                      {errors.imageAlt ? (
                        <p className="text-xs text-destructive" role="alert">
                          {errors.imageAlt.message}
                        </p>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="module-icon-key">Icon key</Label>
                    <Select
                      value={isAdditionalIconKey(iconPathWatched) ? iconPathWatched : "radiology"}
                      onValueChange={(v) => setValue("iconPath", v, { shouldDirty: true })}
                      disabled={!canWrite}
                    >
                      <SelectTrigger id="module-icon-key" aria-label="Icon key">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ADDITIONAL_ICON_KEYS.map((key) => (
                          <SelectItem key={key} value={key}>
                            {ADDITIONAL_ICON_LABELS[key]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Rendered as a lucide icon on /solutions.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 6. SEO */}
            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
                <CardDescription>Overrides for the page title and meta description.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="module-seo-title">SEO title</Label>
                    <span
                      aria-live="polite"
                      className={cn(
                        "text-xs",
                        (seoTitleValue?.length ?? 0) > 60 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                      )}
                    >
                      {seoTitleValue?.length ?? 0}/60
                    </span>
                  </div>
                  <Input
                    id="module-seo-title"
                    placeholder={module.title}
                    maxLength={70}
                    autoComplete="off"
                    aria-invalid={!!errors.seoTitle}
                    {...register("seoTitle")}
                  />
                  {errors.seoTitle ? (
                    <p className="text-xs text-destructive" role="alert">
                      {errors.seoTitle.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="module-seo-description">SEO description</Label>
                    <span
                      aria-live="polite"
                      className={cn(
                        "text-xs",
                        (seoDescriptionValue?.length ?? 0) > 160 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                      )}
                    >
                      {seoDescriptionValue?.length ?? 0}/160
                    </span>
                  </div>
                  <Textarea
                    id="module-seo-description"
                    rows={4}
                    maxLength={200}
                    placeholder="Fallback: the plain-text description"
                    aria-invalid={!!errors.seoDescription}
                    {...register("seoDescription")}
                  />
                  {errors.seoDescription ? (
                    <p className="text-xs text-destructive" role="alert">
                      {errors.seoDescription.message}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sticky save bar */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    "inline-block h-2 w-2 shrink-0 rounded-full",
                    isDirty ? "bg-amber-500" : "bg-primary"
                  )}
                />
              )}
              <span className="truncate">
                {saving
                  ? "Saving..."
                  : isDirty
                    ? "Unsaved changes"
                    : savedAt
                      ? `Saved ${savedAt}`
                      : "No unsaved changes"}
              </span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Drafts autosave locally every 3 seconds
              </span>
              {canWrite ? (
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Save className="mr-2 h-4 w-4" aria-hidden />
                  )}
                  Save module
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </form>

      {/* Confirmations — portaled outside the form so buttons never submit it */}
      <ConfirmDialog
        open={backConfirm}
        onOpenChange={setBackConfirm}
        title="Leave the editor?"
        description="You have unsaved changes. A local draft was saved and can be restored when you come back."
        confirmLabel="Leave anyway"
        onConfirm={() => router.push("/admin/content/modules")}
      />
      <ConfirmDialog
        open={duplicateConfirm}
        onOpenChange={setDuplicateConfirm}
        title="Duplicate now?"
        description="The copy is created from the last SAVED version — your unsaved changes stay on this module."
        confirmLabel="Duplicate"
        destructive={false}
        loading={duplicating}
        onConfirm={duplicate}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete "${module.title}"?`}
        description="This permanently removes the module and its module-scoped FAQs. The action cannot be undone."
        confirmLabel="Delete module"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}



// ---------------------------------------------------------------------------
// Sortable feature row
// ---------------------------------------------------------------------------

function SortableFeatureRow({
  fieldId,
  index,
  value,
  isKey,
  keyCount,
  canWrite,
  onChange,
  onToggleKey,
  onRemove,
}: {
  fieldId: string;
  index: number;
  value: string;
  isKey: boolean;
  keyCount: number;
  canWrite: boolean;
  onChange: (value: string) => void;
  onToggleKey: () => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: fieldId });

  const style: CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-lg border border-border bg-background px-2 py-1.5",
        isDragging && "z-10 shadow-lg ring-1 ring-ring/40"
      )}
    >
      {canWrite ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder feature ${index + 1}`}
          className="inline-flex h-8 w-6 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <span className="inline-flex h-8 w-6 items-center justify-center text-muted-foreground/40">
          <GripVertical className="h-4 w-4" aria-hidden />
        </span>
      )}
      <Input
        aria-label={`Feature ${index + 1}`}
        placeholder="Feature description"
        maxLength={300}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 flex-1"
      />
      {canWrite ? (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleKey}
            aria-pressed={isKey}
            aria-label={
              isKey
                ? `Remove feature ${index + 1} from key features`
                : `Mark feature ${index + 1} as key feature`
            }
            title={isKey ? "Key feature (click to remove)" : `Mark as key feature (${keyCount}/4 selected)`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-accent"
          >
            <Star
              className={cn(
                "h-4 w-4",
                isKey ? "fill-amber-400 text-amber-500" : "text-muted-foreground"
              )}
              aria-hidden
            />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove feature ${index + 1}`}
            title="Remove feature"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </li>
  );
}
